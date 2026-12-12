# User management performance report

Implemented and verified locally on 12 December 2026. No production data was
queried or changed, and no paid infrastructure or new runtime dependency was added.

## 1. Architecture audit

The console uses Next.js server route shells with interactive components under
`components/client/`. Credentialed API calls go to the existing Nest API, which
checks the signed session, current central administrator roles and Firebase
disabled status. Firestore stores central profiles keyed by email and management
audit events; Firebase Auth supplies current account status. Browser memory and
IndexedDB already existed, as did cursor pagination, compression, lazy feature
bundles, debounced search and separate skeleton components.

The implementation preserves these boundaries and the existing authentication
architecture. Private data is fetched only after identity validation. No Firebase
credentials are included in client code.

## 2. Bottlenecks and implementation priorities

1. Promise-only caches did not expose synchronous render snapshots, allowing
   skeleton flashes even when data had already been downloaded. Entries had no
   freshness expiry or useful size bound.
2. Data invalidation was too broad: changing one account could reload unrelated
   profile/app information. Slow persistence could delay usable network results.
3. Components and prefetches did not consistently release shared requests on
   unmount. Concurrent consumers needed cancellation without cancelling each other.
4. A cold 30-day summary issues 19 aggregate queries. Concurrent/repeated requests
   repeated that work, and first-page total counts were repeated unnecessarily.
5. Directory queries downloaded full profile fields and returned unused gender,
   login and nested app timestamps. The session endpoint repeated an Auth lookup
   already performed by its guard in the same request.

Priority was browser snapshots and isolation first, scoped invalidation and
request lifecycle second, then bounded aggregate reuse and compact payloads.
Security checks and audit writes were preserved throughout.

## 3. Changes implemented

- Shared observable query cache provides immediate cached rendering, coalesced
  loads, background reconciliation, error state and bounded retention.
- Directory, summaries, apps, audit and user details use the same query lifecycle.
  Unchanged responses preserve the data reference to avoid needless data updates.
- Cached directory identity previews render while missing detail fields load.
  History loads only when opened; analytics are absent from Users/detail requests.
- Search keeps immediate local matches and the existing 350 ms debounce; Enter
  and paste submit immediately. Server search remains indexed email-prefix search.
- Request leases cancel transport when its last consumer leaves. A 20-second
  response-header deadline bounds stalled fetches; writes are never automatically
  retried. Background GETs request low browser priority where supported.
- Mutation locks prevent duplicate clicks and conflicting simultaneous writes.
  Pending feedback appears immediately; confirmed role/status remain authoritative
  until the server responds. Failures clear pending state, display an error and
  reconcile the affected profile, including possible partial server changes.
- A 30-second in-process aggregate cache coalesces summaries and directory totals.
  Keys include the administrator identity and range; capacity is 64 entries.
- `view=directory` selects a smaller response without changing the default API
  contract. Firestore field projection excludes unrelated profile fields.
- The session service reuses only the matching identity freshly verified by the
  current request's guard, removing its duplicate Auth lookup.

No safe non-security profile-edit endpoint exists in this console. Role changes,
suspension and session revocation therefore use honest pending feedback rather
than asserting an unconfirmed security outcome. No deletion endpoint was added.

## 4. Cache architecture and invalidation

| Layer/resource | Fresh interval | Maximum usable age | Bound |
| --- | --- | --- | --- |
| Browser users, details, summaries, audit | 60 seconds | 5 minutes | 128 inactive query entries / 4 MiB serialized estimate |
| Browser apps/reference responses | 5 minutes | 1 hour | Same shared memory budget |
| IndexedDB | Same timestamps/policies | Expired entries cannot seed usable data | 128 records per administrator; 262,144 JSON characters per saved response |
| Backend totals/summaries | 30 seconds | 30 seconds | 64 entries per API process |

Active observed/in-flight queries are protected from memory eviction and can
temporarily exceed the inactive budget. Serialized estimates are not JavaScript
heap measurements. Disk eviction uses oldest write time and key cursors, avoiding
deserializing every stored response. IndexedDB writes do not block displaying a
network result. Storage failures fall back to memory.

Stale-but-usable data renders immediately; one read-triggered refresh serves all
consumers. There is no timer, focus polling, real-time database listener or
speculative next-page scan. Prefetching starts only the requested screen's small
read while its component downloads, and releases its request lease on navigation.

User mutations invalidate directory variants, the target detail, relevant summary
and global/target audit entries. Unrelated details and app configuration survive.
If the target email is unknown, detail invalidation is conservatively broader.
App mutations invalidate apps. Explicit refresh invalidates its requested resource.
Cross-tab events carry scoped invalidations. Each mutation retains its initiating
identity, preventing completion after account switching from invalidating another
administrator's memory or reusing their pending mutation.

Timestamps, cache versions, abort checks and identity generations prevent stale
responses or delayed persistence from recreating invalidated entries. Disk schema
v2 clears the old untimestamped records once. Logout and 401/403 clear identity and
private cached state; every new API operation still passes fresh backend guards.
Cached data is a bounded snapshot, not authorization or a real-time status promise.

Private HTTP responses retain `Cache-Control: no-store`; no shared CDN cache or
private-response ETag/304 store was added. Application caches provide controlled
identity scoping and invalidation. Existing response compression and Next static
asset caching remain in use. Browser connections remain reusable through fetch.

## 5. Firestore results

The reproducible backend fixture models an indexed million-record population;
only 26 fixture documents exist in memory. It does not load a million documents.

| Operation | Before | After |
| --- | ---: | ---: |
| Two 25-row pages: returned profile documents, including lookahead | 52 | 52 |
| Two page Auth joins | 2 batches | 2 batches |
| Two first-page total requests within the TTL | 2 aggregates | 1 aggregate |
| Ten simultaneous 30-day summaries for one administrator | 190 aggregate calls | 19 aggregate calls |
| Added Firestore writes to maintain caches | 0 | 0 |

The summary comparison is the existing uncached aggregate function versus the
cached service path, executed with instrumented fixture adapters. Counts are
logical SDK operations, not billed reads or index entries. Projection reduces
transport, not Firestore's per-document read charges. Guard reads are unchanged;
security audit and revocation writes are retained. No database schema, new
counter-maintenance writes, collection scan, or new listener was introduced.
The existing targeted-history composite index remains required.

## 6. API and bandwidth results

For the 25-row backend fixture, default versus compact directory responses were
14,783 versus 9,083 JSON bytes (38.6% smaller), and 608 versus 524 gzip bytes
(13.8% smaller). Projected fixture profile transport was 8,025 bytes versus
1,310,625 unprojected bytes. That transport fixture deliberately contains a
50 KB unused field per profile; its percentage is not a production estimate.

An exact replay of the previous browser cache implementation at commit
`8ae9e31ce711d6d12533e756eaee91681743daa4` compared four previously loaded
resources after a user mutation: four reloads became two. This is scoped cache
invalidation, not a claim that all workflows halve their requests.

## 7. Measurements and diagnostics

Cache benchmark: synthetic 80 ms API, 40 ms persistence, 25 rows. Latest local run:

| Measurement | Before | After |
| --- | ---: | ---: |
| Cold usable result | 167.06 ms | 89.32 ms |
| Warm cache read | 0.08 ms | 0.20 ms |
| Display stale snapshot | 0.05 ms | 0.37 ms |
| Value after 61-second revisit | Version 1 indefinitely | Version 2 after one background refresh |

Cold fixture gains come from taking persistence off the response path. These are
single-run local measurements, subject to scheduling noise, not production API
latency claims. Correct expiry adds one necessary on-demand refresh where the
old implementation incorrectly kept data forever; it adds no periodic reads.

Two production-build browser runs used headless Edge, a modeled 10,000-user
directory, 25-row pages, and a deliberate 250 ms delay on every mocked API call.
Cold navigation to usable rows ranged from 2,943 to 6,035 ms; returning to a
cached page took 71.5–80.8 ms, issued no extra request and showed no table skeleton.
Initial Users loaded one session and one directory request, with no summary.
The full Users/Analytics/detail journey downloaded 568,675 script bytes before
compression accounting; this is not an initial-route bundle measurement.

Latest browser diagnostics reported INP 88 ms and CLS 0.192. The preceding run
reported INP 1,312 ms and CLS 0.228, showing substantial local timing variability
and remaining layout movement. These automated samples are not field Core Web
Vitals or percentile/SLO evidence. No trustworthy production baseline exists for
FCP/LCP, CPU, heap, infrastructure costs or Firebase billing in this session.

`window.chefuPerformance()` exposes numeric local query hits/misses/coalescing,
errors, durations, response Content-Length when available, first usable cached
data and Web Vitals. It contains no user identifiers and sends no telemetry.
Web Vitals values retain their native units (CLS is unitless despite the generic
sample field names). Backend `managementDiagnostics()` exposes process-local
stage timings, aggregate cache counters, handler/error counts and reported bytes;
`Server-Timing` exposes handler duration. Handler timing excludes guards, returned
document counters are not billing, and Content-Length can be absent for compressed
or chunked responses. Existing analytics were not replaced or expanded.

## 8. Security and regression verification

- Frontend: 27 tests pass, covering shared reads, cancellation, expiry, cache
  limits, identity isolation, logout, disk fallback, stale-response races,
  mutation coalescing/conflicts, initiating-account invalidation and CSV safety.
- Backend user management: 29 tests pass, covering bounds, cursors, aggregates,
  projections, exact detail lookups, missing Auth users, audit filtering, fresh
  authorization, own-account protection, role preservation, revocation and
  partial failures.
- HTTP/CSRF/auth performance: 27 additional tests pass. Both production builds
  pass TypeScript and compilation.
- Browser performance assertions pass for cached cursor navigation, single
  revalidation, no repeated session gate, failed suspension retaining confirmed
  Active status, duplicate clicks sending one PATCH, 403 removing private rows,
  numeric diagnostics without fixture emails, real IndexedDB eviction at 128
  entries and rejection of late writes with an invalidated disk version.

Reproduce from the frontend repository:

```powershell
npm test
npm run build
node scripts/cache-benchmark.mjs
npm run start -- --port 3101
# In another terminal; all API calls in this test are intercepted fixtures:
node scripts/browser-performance.cjs
```

The browser script uses the existing sibling backend Puppeteer installation, or
`CHEFU_PUPPETEER`, and local Edge when available. From the backend repository:

```powershell
npm run test:user-management
node --import tsx --test src/common/http-security.spec.ts src/common/csrf-protection.spec.ts src/modules/auth/auth-performance.spec.ts
npm run build
node --import tsx scripts/user-management-benchmark.ts
```

## 9. Remaining bottlenecks and rollout

Cold startup still pays for the framework bundle, hydration, identity validation
and first uncached query. Investigate the reported CLS and collect repeated field
FCP/LCP/INP and route timings before setting latency targets. Search is an indexed
email-prefix search; it does not search arbitrary names across the database.
Virtualization is unnecessary for the bounded 25-row default table.

Cold summaries still need 19 aggregates. Cache reuse is per process and per
administrator; mutations on another API instance or changes in other products can
leave aggregates stale for up to 30 seconds. Browser snapshots can remain stale
within their maximum age until a read-triggered refresh or explicit refresh.
Do not treat the displayed snapshot as a live authorization decision. Cancellation
can stop transport but cannot refund Firebase work already issued.

Use deployment host metrics and Firebase usage/export data to measure p50/p95 API
and guard latency, read/index charges, CPU, RSS and real compressed bandwidth.
Only consider shared Redis or incremental counters if measured multi-instance
traffic justifies their ongoing cost and extra writes. No paid cache or monitoring
service was added for this work.

Deploy the backend first (`view` is optional and the legacy response remains
supported), then the console. Retain the existing audit-history index and HTTP
origin/CSRF configuration. No production deployment was performed here.
