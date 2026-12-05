/** Plan and quota of the key that made the call. */
export interface Meta {
  plan?: string;
  fields?: "basic" | "full";
  quota?: { limit?: number; used?: number; remaining?: number; period?: "day" | "month"; resets_at?: string };
}

export interface IpResult {
  success: boolean;
  ip: string;
  version: 4 | 6;
  location?: {
    continent?: string;
    continent_code?: string;
    country?: string;
    country_code?: string;
    region?: string;
    city?: string;
    district?: string | null;
    postal_code?: string;
    latitude?: number;
    longitude?: number;
    accuracy_radius_km?: number;
    is_eu?: boolean;
  };
  timezone?: { id?: string; utc_offset?: string; is_dst?: boolean; current_time?: string };
  network?: {
    asn?: number;
    isp?: string;
    organization?: string;
    domain?: string;
    connection_type?: string;
    asn_name?: string;
    org_domain?: string;
    holding?: string;
    holding_domain?: string;
    usage?: string;
    hostname?: string;
    range?: { start?: string; end?: string; size?: number };
    rpki?: string;
    anycast?: { prefix?: string; sites?: number; countries?: number; cities?: { city: string; country_code: string }[] } | null;
    speed_mbps?: { download?: number; upload?: number };
  };
  country_info?: {
    calling_code?: string;
    tld?: string;
    currency?: { code?: string; symbol?: string };
    languages?: string[];
  };
  security?: {
    is_vpn?: boolean;
    vpn_provider?: string | null;
    is_proxy?: boolean;
    is_tor?: boolean;
    is_hosting?: boolean;
    is_threat?: boolean;
    threat_type?: string | null;
    threat_confidence?: number;
    threat_reports?: number;
    threat_last_seen?: string | null;
    verified_crawler?: { bot: string; operator: string; prefix: string } | null;
  };
  abuse?: { email?: string };
  meta?: Meta;
  [key: string]: unknown;
}

export interface BlacklistResult {
  success: boolean;
  ip: string;
  listed: boolean;
  meta?: Meta;
  [key: string]: unknown;
}

export interface MacResult {
  success: boolean;
  mac: string;
  found: boolean;
  oui?: string;
  normalized?: string;
  is_multicast?: boolean;
  is_local?: boolean;
  is_randomized?: boolean;
  vendor?: {
    company?: string;
    country_code?: string;
    short_name?: string | null;
    website?: string | null;
    country?: string;
    address?: string;
    industry?: string | null;
    founded?: string | null;
    headquarters?: string | null;
    total_ouis?: number;
  };
  block?: { type?: string; start?: string; end?: string; size?: number };
  device?: { type?: string | null; interface?: string | null; is_virtual_machine?: boolean; vm_platform?: string | null };
  registry_updated?: string;
  meta?: Meta;
  [key: string]: unknown;
}

export interface BatchResult<T> {
  success: boolean;
  count: number;
  results: T[];
  meta?: Meta;
}

/** Compact view of one address, as the keyless lookup returns it. */
export interface Server {
  ip: string;
  version: 4 | 6;
  report_url: string;
  asn?: number | null;
  isp?: string | null;
  organization?: string | null;
  domain?: string | null;
  type?: string | null;
  country?: string | null;
  country_code?: string | null;
  region?: string | null;
  city?: string | null;
  security?: { is_vpn: boolean; is_proxy: boolean; is_tor: boolean; is_hosting: boolean };
  reserved?: boolean;
  found?: boolean;
}

/** Result of {@link IPWhois.lookup}: an IP address or a domain and the server behind it. */
export interface HostResult {
  query: string;
  kind: "ip" | "domain";
  addresses?: string[];
  server?: Server;
  blacklist?: { listed: boolean } | null;
  report_url: string;
}

export interface ClientOptions {
  /** API key from https://ipwhois.net/account/api. Needed for everything except lookup() and myIp(). */
  apiKey?: string;
  /** Request timeout in milliseconds. Default 10000. */
  timeout?: number;
  /** Your own fetch, for tests or proxies. Default: global fetch. */
  fetch?: typeof fetch;
  /** Added to the User-Agent header, for example "my-app/2.1". */
  userAgent?: string;
}

export interface AsnResult {
  success: boolean;
  asn: number;
  found: boolean;
  name?: string;
  organization?: string | null;
  domain?: string | null;
  country?: string | null;
  country_code?: string | null;
  connection_type?: string | null;
  ipv4?: { ranges: number; addresses: number };
  ipv6?: { ranges: number };
  countries?: { country_code: string; country: string; ipv4_ranges: number; ipv6_ranges: number }[];
  report_url?: string;
  /** Paid plans. */
  holding?: string | null;
  /** Paid plans. */
  holding_domain?: string | null;
  /** Paid plans: first 50 IPv4 ranges by address. */
  ipv4_ranges?: { start: string; end: string; size: number; country_code: string | null; city: string | null }[];
  meta?: Meta;
}
