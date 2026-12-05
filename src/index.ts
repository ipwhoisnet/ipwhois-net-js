import type {
  AsnResult,
  BatchResult,
  BlacklistResult,
  ClientOptions,
  HostResult,
  IpResult,
  MacResult,
  Meta,
  Server,
} from "./types.js";

export type * from "./types.js";

export const VERSION = "1.1.0";
const API = "https://ipwhois.net/api/v1";
const LOOKUP = "https://ipwhois.net/api/ext/v1/lookup.php";

/** Thrown for every failed call. `code` is the API error code, for example `missing_key` or `rate_limited`. */
export class IPWhoisError extends Error {
  readonly code: string;
  readonly status: number;
  /** Seconds to wait before trying again, when the API says so. */
  readonly retryAfter?: number;

  constructor(message: string, code: string, status: number, retryAfter?: number) {
    super(message);
    this.name = "IPWhoisError";
    this.code = code;
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

export class IPWhois {
  private readonly apiKey: string;
  private readonly timeout: number;
  private readonly fetchImpl: typeof fetch;
  private readonly ua: string;

  constructor(options: ClientOptions = {}) {
    this.apiKey = (options.apiKey ?? "").trim();
    this.timeout = options.timeout ?? 10000;
    this.fetchImpl = options.fetch ?? globalThis.fetch;
    this.ua = `ipwhois-net-js/${VERSION}` + (options.userAgent ? ` ${options.userAgent}` : "");
    if (typeof this.fetchImpl !== "function") throw new Error("No fetch available. Use Node 18 or newer, or pass options.fetch.");
  }

  /**
   * Network, location and blacklist status of an IP address, a domain or a URL. Works without an API key
   * (200 lookups a day per connection). With a key the call counts on that key.
   */
  async lookup(query: string): Promise<HostResult> {
    const host = String(query ?? "").trim();
    if (!host) throw new IPWhoisError("Give an IP address, a domain or a URL.", "invalid_host", 400);
    const body = await this.request<{ host: HostResult & { error?: { code: string; message: string } } }>(LOOKUP, {
      headers: { "X-Lookup-Host": host },
    });
    if (body.host.error) throw new IPWhoisError(body.host.error.message, body.host.error.code, 200);
    return body.host;
  }

  /** Your own public IP address with its network and location. No key needed. */
  async myIp(): Promise<Server> {
    const body = await this.request<{ self: Server }>(LOOKUP + "?self=1");
    return body.self;
  }

  /** Full details of one IPv4 or IPv6 address. Leave `ip` empty for the caller's own address. Needs a key. */
  async ip(ip?: string, options: { fields?: string[] } = {}): Promise<IpResult> {
    const path = ip ? "/ip/" + encodeURIComponent(ip.trim()) : "/ip";
    return this.request<IpResult>(API + path + fieldsQuery(options.fields), { key: true });
  }

  /** Many addresses in one call (paid plans). */
  async ipBatch(ips: string[], options: { fields?: string[] } = {}): Promise<BatchResult<IpResult>> {
    return this.request(API + "/ip/batch" + fieldsQuery(options.fields), { key: true, json: { ips } });
  }

  /** Whether an IP address is on the IPWHOIS.net blacklist. Needs a key. */
  async blacklist(ip: string): Promise<BlacklistResult> {
    return this.request(API + "/blacklist/" + encodeURIComponent(ip.trim()), { key: true });
  }

  /** Blacklist status of many addresses in one call (paid plans). */
  async blacklistBatch(ips: string[]): Promise<BatchResult<BlacklistResult>> {
    return this.request(API + "/blacklist/batch", { key: true, json: { ips } });
  }

  /** Vendor and block of a MAC address or OUI prefix. Needs a key. */
  async mac(mac: string): Promise<MacResult> {
    return this.request(API + "/mac/" + encodeURIComponent(mac.trim()), { key: true });
  }

  /** OUI blocks registered to a vendor name (paid plans). */
  async macSearch(vendor: string): Promise<{ success: boolean; [key: string]: unknown }> {
    return this.request(API + "/mac/search?vendor=" + encodeURIComponent(vendor.trim()), { key: true });
  }

  /** Who runs an autonomous system, where, and how much address space it holds. Needs a key; counts as one IP lookup. */
  async asn(asn: string | number): Promise<AsnResult> {
    const n = String(asn).trim().replace(/^AS/i, "");
    return this.request(API + "/asn/" + encodeURIComponent(n), { key: true });
  }

  /** Plan, rate limit and quota of your key. Does not count against the quota. */
  async usage(): Promise<{ success: boolean; meta?: Meta; [key: string]: unknown }> {
    return this.request(API + "/usage", { key: true });
  }

  private async request<T>(
    url: string,
    opts: { key?: boolean; json?: unknown; headers?: Record<string, string> } = {},
  ): Promise<T> {
    if (opts.key && !this.apiKey) {
      throw new IPWhoisError(
        "This call needs an API key. Create a free one at https://ipwhois.net/account/api",
        "missing_key",
        401,
      );
    }
    const headers: Record<string, string> = { Accept: "application/json", "User-Agent": this.ua, ...opts.headers };
    if (this.apiKey) headers["X-API-Key"] = this.apiKey;
    if (opts.json !== undefined) headers["Content-Type"] = "application/json";
    let res: Response;
    try {
      res = await this.fetchImpl(url, {
        method: opts.json === undefined ? "GET" : "POST",
        headers,
        body: opts.json === undefined ? undefined : JSON.stringify(opts.json),
        signal: AbortSignal.timeout(this.timeout),
      });
    } catch (e) {
      const timedOut = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
      throw new IPWhoisError(timedOut ? "The request timed out." : "Could not reach ipwhois.net.", timedOut ? "timeout" : "network", 0);
    }
    const body = (await res.json().catch(() => null)) as { success?: boolean; error?: { code?: string; message?: string; retry_after?: number } } | null;
    if (!res.ok || !body || body.success === false) {
      const retry = Number(res.headers.get("Retry-After")) || body?.error?.retry_after || undefined;
      throw new IPWhoisError(
        body?.error?.message ?? `ipwhois.net answered with HTTP ${res.status}.`,
        body?.error?.code ?? (res.status === 429 ? "rate_limited" : "http_" + res.status),
        res.status,
        retry,
      );
    }
    return body as T;
  }
}

function fieldsQuery(fields?: string[]): string {
  return fields && fields.length ? "?fields=" + encodeURIComponent(fields.join(",")) : "";
}

export default IPWhois;
