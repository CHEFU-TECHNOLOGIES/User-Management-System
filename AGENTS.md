<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->


## Component boundaries

- Keep React client and server components in separate files and directories.
- Put browser controllers and hooks under `components/client/`, grouped by feature.
  Add `"use client"` only to actual entry points imported by Server Components.
  Nested controllers and hooks inherit that boundary and do not need duplicate directives.
- Put hook-free views, display components, skeletons and their styles under
  `components/presentation/`. Keep state, effects, requests, browser APIs and
  mutation/export handlers in hooks or utilities, outside the view modules.
  Thin client adapters connect hooks to views. Keep view models and formatters
  independent of the browser API/cache module.
- Keep Next.js route pages and layouts in `app/` as Server Components. Put reusable
  server components in `components/server/` when needed. Do not add `"use client"`
  to route pages or layouts; extract interactive behavior into client components.
- Never import a server component or server-only module into a client module.
  Compose server content from a Server Component and pass it through props when needed.
- A component imported by a client component also runs in the client graph, even
  if it has no hooks. Do not label it a Server Component merely because it is presentational.
- Presentation modules with event props inherit their importing client boundary;
  they are not automatically Server Components. Truly static content should be
  composed in `components/server/` and passed through React node slots. Never
  import server modules into a client controller or view.
- Keep each code file under 500 lines; split by component, hook, UI, or utility.
