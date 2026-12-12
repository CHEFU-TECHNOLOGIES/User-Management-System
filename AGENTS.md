<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->


## Component boundaries

- Keep React client and server components in separate files and directories.
- Put client components, client hooks, and their presentation dependencies under
  `components/client/`, grouped by feature. Begin their TypeScript/TSX modules
  with `"use client"` so the client boundary is explicit.
- Keep Next.js route pages and layouts in `app/` as Server Components. Put reusable
  server components in `components/server/` when needed. Do not add `"use client"`
  to route pages or layouts; extract interactive behavior into client components.
- Never import a server component or server-only module into a client module.
  Compose server content from a Server Component and pass it through props when needed.
- A component imported by a client component also runs in the client graph, even
  if it has no hooks. Do not label it a Server Component merely because it is presentational.
- Keep each code file under 500 lines; split by component, hook, UI, or utility.
