# ipwhois-net

Official JavaScript and TypeScript client for the [IPWHOIS.net API](https://ipwhois.net/api): where an IP address is, which network owns it, what kind of connection it is, whether it is on the blacklist, and who made a MAC address.

No dependencies. Works in Node 18+, Deno, Bun, Cloudflare Workers and browsers with `fetch`. Types included.

```
npm install ipwhois-net
```

## Quick start

```js
import { IPWhois } from "ipwhois-net";

const ipw = new IPWhois(); // no key needed for lookup() and myIp()

const r = await ipw.lookup("github.com");
console.log(r.server.ip, r.server.isp, r.server.country, r.blacklist?.listed);

const me = await ipw.myIp();
console.log(me.ip, me.city);
```

With a free API key from [ipwhois.net/account/api](https://ipwhois.net/account/api) you get the full API:

```js
const ipw = new IPWhois({ apiKey: process.env.IPWHOIS_KEY });

const ip = await ipw.ip("8.8.8.8");
console.log(ip.location.city, ip.network.asn, ip.network.connection_type);

const bl = await ipw.blacklist("185.220.101.4");
console.log(bl.listed);

const mac = await ipw.mac("00:1A:2B:3C:4D:5E");
console.log(mac.vendor?.company);

const as = await ipw.asn("AS15169");
console.log(as.name, as.ipv4?.ranges);
```

CommonJS works too: `const { IPWhois } = require("ipwhois-net");`

## Methods

| Method | Key | What it returns |
|---|---|---|
| `lookup(ipOrDomainOrUrl)` | no | network, location and blacklist status of an IP, or of the server behind a domain |
| `myIp()` | no | your own public IP with network and location |
| `ip(ip?, { fields })` | yes | everything about one IP address; empty `ip` means your own |
| `ipBatch(ips, { fields })` | paid plan | many addresses in one call |
| `blacklist(ip)` | yes | `listed: true` or `false` |
| `blacklistBatch(ips)` | paid plan | many addresses in one call |
| `mac(mac)` | yes | vendor, block and device type of a MAC address or OUI |
| `macSearch(vendor)` | paid plan | OUI blocks registered to a vendor |
| `asn(asn)` | yes | who runs an AS number, its countries and how many IPv4 and IPv6 ranges it holds |
| `usage()` | yes | plan and quota of your key, not counted |

Options: `new IPWhois({ apiKey, timeout, fetch, userAgent })`. `timeout` is in milliseconds, default 10000.

## Errors

Every failed call throws an `IPWhoisError` with `code`, `status` and, when the API sends it, `retryAfter` in seconds.

```js
import { IPWhoisError } from "ipwhois-net";

try {
  await ipw.ip("8.8.8.8");
} catch (e) {
  if (e instanceof IPWhoisError && e.code === "rate_limited") {
    console.log("wait", e.retryAfter, "seconds");
  }
}
```

## Limits

Without a key: 200 lookups a day per connection, basic fields. A free key: 1,000 a day. Paid plans: more lookups, full fields and batch calls. See [pricing](https://ipwhois.net/pricing).

## License

MIT
