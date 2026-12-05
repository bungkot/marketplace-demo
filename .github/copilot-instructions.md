# GitHub Copilot context

The portable repository workflow and current workspace limitations are in [`AGENTS.md`](../AGENTS.md). There is no `docs/README.md`; use [`docs/ARCHITECTURE.md`](../docs/ARCHITECTURE.md), [`docs/ROADMAP.md`](../docs/ROADMAP.md), and [`supabase-schema.sql`](../supabase-schema.sql) as the available project context.

## Verified project state

- The current workspace contains documentation and `supabase-schema.sql`, but no Next.js source tree, `package.json`, or test/build setup.
- The docs describe a planned or historically built marketplace using Next.js App Router, TypeScript, and Supabase. Treat their descriptions and checklists as claims, not verified evidence of a working application.
- The SQL schema currently defines `listings` and `messages`, a public `listing-images` bucket, and permissive RLS policies. In particular, message reads/inserts and listing inserts are allowed to anyone, and image uploads are not restricted to authenticated users. Do not describe this schema as production-safe; consider these access rules when asked to assess or change data access.
- Authentication, application-side validation, upload limits, API handlers, and runtime behavior are not verifiable from the files currently present.
- Do not scaffold a replacement app unless the user explicitly asks. If a requested change depends on missing application code, state what is missing rather than inventing implementation details.

## Copilot customizations

- Select a profile from `.github/agents/` only when its role matches the task. The QA reviewer and accessibility runtime tester are intended to be read-only.
- Skills in `.github/skills/` are optional, task-specific resources. Load only a relevant skill; do not treat their presence as a requirement to use them.
- Custom instruction and agent files are model guidance, not enforcement. Their presence does not prove a specific Copilot harness or feature loaded them.
- When a task depends on a customization, verify discovery and behavior in the intended Copilot experience. Report missing tools, unsupported features, and unverified behavior explicitly.

Keep this file specific to GitHub Copilot. Put shared repository rules in `AGENTS.md` and project facts in their owning files under `docs/` or the schema. Create a separate durable handoff document only when cross-session state materially needs to be preserved.
