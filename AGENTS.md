<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Application architecture
- Keep the TanStack Start React/TypeScript/Tailwind stack with authenticated HTTP endpoints under /api; the supported hosting runtime is Workers.
- Access the existing Neon database only through the linked connector gateway, binding all values; schema installation is a one-off operation from database/schema.sql, never a request-time migration.
- Own authentication uses usuarios, bcrypt hashes and issuer/audience-validated JWT HttpOnly cookies; derive identity on the server and verify same-origin JSON writes.
- Business formulas live in src/lib/movement.ts and are shared by capture and persistence; server recomputes derived totals from assigned activity participation.
- PWA service workers must never cache API, session or authenticated navigation; registration is disabled in dev and all Lovable preview hosts.

- Catalog administration shares socios for both socios and agencias; catalog.server.ts owns validated, parameterized writes and blocks deletion of referenced records to preserve history.
- External Vercel builds explicitly select Nitro's Vercel preset when VERCEL=1; managed Lovable builds retain Workers, so one source tree preserves both deployment outputs without bypassing the Neon connector.
