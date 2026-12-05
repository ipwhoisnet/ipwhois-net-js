import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
import { IPWhois, IPWhoisError } from "../dist/esm/index.js";

function fakeFetch(status, body, seen = []) {
  return async (url, init) => {
    seen.push({ url, init });
    return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
  };
}

test("lookup works without a key and sends the host in a header", async () => {
  const seen = [];
  const c = new IPWhois({
    fetch: fakeFetch(200, { success: true, host: { query: "dns.google", kind: "domain", server: { ip: "8.8.8.8" } } }, seen),
  });
  const r = await c.lookup("dns.google");
  assert.equal(r.server.ip, "8.8.8.8");
  assert.equal(seen[0].url, "https://ipwhois.net/api/ext/v1/lookup.php");
  assert.equal(seen[0].init.headers["X-Lookup-Host"], "dns.google");
  assert.equal(seen[0].init.headers["X-API-Key"], undefined);
});

test("calls that need a key fail early without one", async () => {
  const c = new IPWhois({ fetch: fakeFetch(200, {}) });
  await assert.rejects(c.blacklist("1.2.3.4"), (e) => e instanceof IPWhoisError && e.code === "missing_key");
});

test("key, paths and batch body", async () => {
  const seen = [];
  const c = new IPWhois({ apiKey: " k123 ", fetch: fakeFetch(200, { success: true, ip: "8.8.8.8" }, seen) });
  await c.ip("8.8.8.8", { fields: ["location", "network"] });
  await c.blacklistBatch(["1.1.1.1", "8.8.8.8"]);
  await c.mac("00:1A:2B:3C:4D:5E");
  await c.asn("AS15169");
  assert.equal(seen[0].url, "https://ipwhois.net/api/v1/ip/8.8.8.8?fields=location%2Cnetwork");
  assert.equal(seen[0].init.headers["X-API-Key"], "k123");
  assert.equal(seen[1].init.method, "POST");
  assert.deepEqual(JSON.parse(seen[1].init.body), { ips: ["1.1.1.1", "8.8.8.8"] });
  assert.equal(seen[2].url, "https://ipwhois.net/api/v1/mac/00%3A1A%3A2B%3A3C%3A4D%3A5E");
  assert.equal(seen[3].url, "https://ipwhois.net/api/v1/asn/15169");
});

test("API errors become IPWhoisError", async () => {
  const c = new IPWhois({ apiKey: "k", fetch: fakeFetch(429, { success: false, error: { code: "rate_limited", message: "Slow down." } }) });
  await assert.rejects(c.ip("8.8.8.8"), (e) => e.code === "rate_limited" && e.status === 429 && e.message === "Slow down.");
  const d = new IPWhois({ fetch: fakeFetch(200, { success: true, host: { query: "x.invalid", error: { code: "not_resolved", message: "No A record." } } }) });
  await assert.rejects(d.lookup("x.example"), (e) => e.code === "not_resolved");
});

test("CommonJS build loads", () => {
  const require = createRequire(import.meta.url);
  const cjs = require("../dist/cjs/index.cjs");
  assert.equal(typeof cjs.IPWhois, "function");
  assert.equal(cjs.VERSION, "1.1.0");
});
