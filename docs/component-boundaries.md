# UI and logic boundaries

The two explicit client entry points are the admin dashboard and performance
monitor, because Server Components import them directly. Their nested controllers
and hooks inherit that client boundary without repeating `"use client"`.

## Directories

- `app/`: server route pages and layouts.
- `components/server/`: server-only composition. `AdminWorkspace` passes the
  server-rendered session skeleton and static workspace content through React
  node slots, rather than importing server components into client modules.
- `components/client/`: browser hooks and thin component adapters. Hooks own
  session/query subscriptions, navigation, local state, effects, cancellation,
  clipboard/export operations and mutation handlers.
- `components/presentation/`: hook-free JSX views, display components, skeletons
  and styles. Views receive data and callbacks; they do not fetch, subscribe or
  read browser globals. They can contain ordinary rendering conditions and map
  display data into elements.
- `lib/`: API/cache infrastructure, types, pure presentation models, formatters
  and utilities. Browser-independent display helpers import API types only,
  without importing the browser cache machinery at runtime.

## Feature pattern

For example, `components/client/dashboard/admin-dashboard.tsx` connects
`use-admin-workspace.ts` to
`components/presentation/dashboard/admin-dashboard-view.tsx`. The directory,
welcome message, audit log, apps, registration form, user details, user controls,
history and table navigation follow the same separation.

Presentation view contracts use type-only hook return types; those imports are
erased from the JavaScript output. Data formatting and chart geometry live in
pure `lib` helpers. State transitions and security-sensitive mutation intents
remain inside the corresponding client hooks.

## Execution rules

A file without `"use client"` is not automatically a Server Component. A view
imported beneath the dashboard's client entry is still included in that client
graph, even if it contains no hooks. Event-bearing views must be used below a
client boundary. Reusable skeletons and other static presentation can also be
rendered directly by a Server Component.

Never import `components/server/` into a client controller or its presentation
view. Pass rendered server content through slots instead. Keep sensitive reads
behind the existing API/session boundary; this refactor introduces no new data
request, polling, prefetch or Firestore operation.

Removing redundant directives makes the boundary explicit; it does not itself
remove transitive client code or guarantee faster loading. Moving static content
to server composition keeps its rendering implementation outside the client
graph. Interactive data-dependent views still require client execution with the
current authentication architecture.
