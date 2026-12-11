# Documentation source map

The Zola homepage and first-operator guide live in this repository. The Leptos application under `apps/web` in the application repository is the administrative console. Its README documents a component of the product.

The paths below are relative to the [Permesi application repository](https://github.com/permesi/permesi/tree/main). The homepage links to existing destinations while the upstream authors maintain the technical material.

| Website section | Maintained sources | Publishing role |
| --- | --- | --- |
| Get started | Website `content/start-here.md`, application `README.md`, `SETUP.md`, `apps/web/README.md` | Keep the first-operator walkthrough local. Link its individual operations to the application version it rehearses. |
| Integrate applications | `docs/oauth-foundation.md`, `docs/oauth-token-exchange.md`, `docs/oauth-refresh-tokens.md`, `docs/resource-lifecycle.md`, `tools/better_auth_interop/README.md` | Start with client registration and PKCE. Follow with issuance, offline access, tenant context, and the confidential-client example. |
| Authentication | `docs/authentication-operations.md`, `docs/registration-security.md`, `docs/opaque-exchanges.md`, `docs/webauthn-exchanges.md`, `docs/mfa-lifecycle.md` | Follow the implemented sign-up, password, passkey, and MFA lifecycles. |
| Deploy & operate | `SETUP.md`, `services/genesis/README.md`, `services/permesi/README.md`, `apps/web/README.md`, `openbao/README.md`, `openbao/contrib/opentofu/README.md`, `db/sql/README.md` | Group service configuration, key provisioning, OpenTofu, and SQL bootstrap. Keep links to the canonical SQL scripts, including `db/sql/00_init.sql` and `db/sql/check.sql`. Kubernetes installation belongs to the [Helm guide](https://github.com/permesi/permesi-helm/blob/sandbox/docs/install-guide.md). |
| Architecture & security | `docs/architecture.md`, `docs/database-hardening.md`, `docs/tenant-mutation-deadlines.md`, `docs/admin-tenant-inspection.md`, `docs/operator-designation.md`, `docs/account-containment.md`, `.github/SECURITY.md` | Link service boundaries, database roles, tenant and operator authority, and vulnerability reporting. |
| Test & verify | `docs/ci-and-testing.md`, `docs/oauth-scenarios.md`, `docs/smtp-external-smoke.md`, `services/genesis/tests/README.md`, both services’ `openapi/schemathesis/README.md`, `.github/workflows/README.md` | Send operators to the current scenario runner, SMTP smoke test, and schema checks. Link [oauth.how](https://oauth.how/) for protocol education. A deployment tester there would be a future integration. |
| API reference | `docs/openapi/genesis.json`, `docs/openapi/permesi.json`, `docs/redoc/index.html` and its logo | Keep both generated specifications together and link the [published API reference](https://permesi.github.io/permesi/). |
| Contribute | `CONTRIBUTING.md`, `AGENTS.md`, `AI_POLICY.md`, `.github/PULL_REQUEST_TEMPLATE.md`, `docs/README.md` | Retain upstream contribution and review instructions. Use the docs index to detect newly added guides. |

## Diagrams

All diagram paths are under `docs/diagrams/`. Keep each D2 source next to the corresponding SVG. The standalone overview has an SVG source.

| Destination | Diagram stems |
| --- | --- |
| Get started and deployment | `fresh-install` |
| Architecture and service trust | `permesi-overview`, `split-trust-architecture` |
| User authentication and replica continuity | `auth-session-flow` |
| Integration and tenant authorization | `oauth-oidc-flow`, `tenant-authorization-model` |

The split-trust SVG and D2 still describe PASERK URL refresh on an unknown key. The runtime reader loads the core OpenBao KV record in the background. The handler rejects unknown IDs locally and requires a fresh snapshot. Update the upstream illustration before publishing it as runtime guidance. [Admission handler](https://github.com/permesi/permesi/blob/main/services/permesi/src/api/handlers/mod.rs)

## Publishing approach for the migration

1. Pin the application revision in the website build. Choose a matching Helm revision separately. Record the repository, revision, original path, destination route, and owner for each imported document.
2. Stage generated Zola content in a build directory. Resolve relative Markdown and HTML links against each original source path before mapping them to website routes. For files outside the import, use a revision-pinned upstream link. Preserve query strings and fragments.
3. Stage images, SVGs, and companion D2 files from that same revision with their relative directory structure intact. Preserve explicit anchor IDs and map GitHub heading fragments to the rendered Zola IDs, including duplicate headings.
4. Display the source revision on each imported page. Link **View source** to that revision and **Edit this page** to the upstream maintained branch and original file. Keep edits to generated output out of version control.
5. Build the preview and crawl the rendered pages for link targets, images, and fragments when updating the pin. Review diagrams and protocol descriptions against the pinned implementation. Promote the site artifact after those checks pass.
