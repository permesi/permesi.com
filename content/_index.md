+++
title = "Your identity, everywhere."
description = "Create a private-by-default digital identity and universal avatar without email-hash tracking—then sign in with passkeys or open the Developer Console on the same account to build OAuth 2.0 and OpenID Connect applications."

[extra.actors]
browser = ["Browser", "User or console"]
app = ["Client app", "Third-party site"]
genesis = ["Genesis", "Edge admission"]
permesi = ["Permesi", "Identity core"]
ingress = ["Ingress", "HTTPS routing"]
postgres = ["PostgreSQL", "Metadata & state"]
storage = ["S3 / RustFS", "Avatar binaries"]
openbao = ["OpenBao", "Key custody"]

[[extra.views]]
name = "Universal avatars & S3"
actors = ["app", "permesi", "postgres", "storage", "browser"]
doc = "docs/public-identity.md"
branch = "sandbox"

[[extra.views.steps]]
title = "Embed without API keys"
from = "app"
to = "permesi"
label = "Request public avatar"
text = "Any website or app embeds a user’s avatar by public username or immutable public ID—no OAuth client, API key, or email hash required."
detail = "GET /<username>/avatar?s=128\nGET /a/<public-id>?s=128\nSupported sizes are bounded to 64, 128, 256, and 512 px so arbitrary transforms cannot fragment CDN caches."

[[extra.views.steps]]
title = "Enforce privacy and ETags"
from = "permesi"
to = "postgres"
label = "Check visibility & prefix"
text = "Permesi checks that avatar_public is enabled, reads the active versioned S3 prefix and SHA-256 ETag, and short-circuits conditional 304 requests before touching object storage."
detail = "PostgreSQL stores only metadata and versioned prefixes (avatars/<public_id>/<avatar_version>)—never image binaries.\nIf avatar_public is false, Permesi serves a deterministic fallback SVG or 404 (?d=404)."

[[extra.views.steps]]
title = "Fetch from private S3 via s3m-core"
from = "permesi"
to = "storage"
label = "Signed GetObject"
text = "Using s3m-core, Permesi fetches the pre-rendered PNG variant from a private S3-compatible bucket (AWS S3, RustFS, R2, etc.) and verifies PNG magic bytes and length."
detail = "Bucket stays strictly private—public visibility is enforced by Permesi.\nAvatar traffic uses isolated concurrency budgets so an S3 outage never degrades sign-in, OAuth/OIDC, or account management."

[[extra.views.steps]]
title = "Deliver with CDN-friendly headers"
from = "permesi"
to = "browser"
label = "Cached PNG response"
text = "Permesi returns the sanitized PNG with EXIF stripped, ETag validation, nosniff, and Cross-Origin-Resource-Policy: cross-origin. Turning off visibility revokes future fetches."
detail = "200 OK · Content-Type: image/png\nETag: \"a-<sha256>-128\"\nCross-Origin-Resource-Policy: cross-origin\nReplaced or deleted avatars are purged asynchronously by a claim-fenced cleanup worker."

[[extra.views]]
name = "How it works"
actors = ["genesis", "browser", "permesi"]
doc = "docs/architecture.md"

[[extra.views.steps]]
title = "Ask for admission"
from = "browser"
to = "genesis"
label = "Request a pass"
text = "Before starting password sign-in, the web app asks Genesis for a pass. This short-lived admission credential lets the browser submit a protected request."
detail = "GET /token?client_id=<console-client-id>\nGenesis checks the registered client, records the token ID in its database, and asks OpenBao Transit to sign."

[[extra.views.steps]]
title = "Return the signed pass"
from = "genesis"
to = "browser"
label = "Signed admission pass"
text = "Genesis sends the pass back to the browser. At this point the user still needs to prove who they are."
detail = "Response field: token\nThe PASETO v4.public credential identifies an admitted request. Only Permesi can authenticate the user and issue an identity session."

[[extra.views.steps]]
title = "Start a separate login request"
from = "browser"
to = "permesi"
label = "Pass + login request"
text = "The browser contacts Permesi directly with the pass and the first OPAQUE password message. Genesis has finished its part in this request."
detail = "POST /v1/auth/opaque/login/start\nX-Permesi-Zero-Token: <admission-pass>\nThe browser performs the password computation locally."

[[extra.views.steps]]
title = "Check admission and begin sign-in"
from = "permesi"
to = "browser"
label = "Password challenge"
text = "Permesi checks the pass against its fresh local key snapshot, saves the pending exchange, and returns a password challenge. The browser still has to finish the proof."
detail = "POST /v1/auth/opaque/login/finish uses a fresh admission credential. Permesi verifies the proof and account state before issuing a session or an MFA challenge. OAuth and existing-session endpoints apply their own checks."

[[extra.views]]
name = "OAuth & OpenID Connect"
actors = ["app", "browser", "permesi"]
doc = "docs/oauth-foundation.md"

[[extra.views.steps]]
title = "Discover the issuer"
from = "app"
to = "permesi"
label = "Issuer metadata"
text = "A confidential client such as the Better Auth example reads Permesi’s discovery document to find the authorization, token, and signing-key endpoints."
detail = "GET /.well-known/openid-configuration\nPublic signing keys: GET /jwks.json\nThe app is configured with the expected HTTPS issuer."

[[extra.views.steps]]
title = "Open the authorization request"
from = "browser"
to = "permesi"
label = "Authorize with PKCE"
text = "The app sends the browser to Permesi. Permesi checks the client, exact callback URL, scopes, and S256 challenge, then saves the request across login."
detail = "GET /authorize\nresponse_type=code · scope=openid profile email\ncode_challenge_method=S256\nThe client also supplies its state, nonce, and organization context."

[[extra.views.steps]]
title = "Sign in and approve access"
from = "browser"
to = "permesi"
label = "Consent decision"
text = "After user authentication, Permesi resumes the request and presents the requested access. The user can approve it for this app—and revoke it anytime under Connected apps."
detail = "GET /authorize/resume?request_id=<request-id>\nPOST /authorize/consent\nPermesi checks the session, form protection, membership, and grant context."

[[extra.views.steps]]
title = "Redirect with a one-time code"
from = "permesi"
to = "browser"
label = "Callback redirect"
text = "Permesi sends the browser back to the registered app callback. The browser carries a one-time authorization code and the state used to correlate the request."
detail = "303 See Other\nLocation: https://app.example/api/auth/callback/permesi?code=<code>&state=<state>&iss=<issuer>\nThe app checks the returned state before redemption."

[[extra.views.steps]]
title = "Deliver the callback"
from = "browser"
to = "app"
label = "Code and state"
text = "Your browser follows the redirect to the app. The app matches the returned state to the sign-in it started before it sends the code to Permesi."
detail = "GET /api/auth/callback/permesi?code=<code>&state=<state>&iss=<issuer>\nThe Better Auth fixture rejects a changed state before token exchange."

[[extra.views.steps]]
title = "Exchange the code on the server"
from = "app"
to = "permesi"
label = "Code + verifier"
text = "The app server authenticates to Permesi and sends the code and original verifier. Permesi checks the binding and consumes the code once."
detail = "POST /token\nClient authentication: HTTP Basic\ngrant_type=authorization_code\nFields: code, redirect_uri, code_verifier"

[[extra.views.steps]]
title = "Verify identity and use access"
from = "permesi"
to = "app"
label = "ID and access tokens"
text = "The app verifies the ID token for this sign-in. It can use the separate access token to request approved profile information and then create its own app session."
detail = "The Better Auth fixture validates the signed ID token and nonce. It calls /userinfo with Authorization: Bearer <access-token>. Published profile and picture claims are released only when both scope and publication allow."

[[extra.views.steps]]
title = "Renew or end offline access"
from = "app"
to = "permesi"
label = "Optional refresh"
text = "An app granted offline access can rotate its refresh token. It can also revoke the refresh-token family when continued access is no longer needed."
detail = "Optional branch beyond the Better Auth example. Issuance requires openid offline_access, a nonce, explicit prompt=consent, and an allowed grant.\nPOST /token · grant_type=refresh_token\nPOST /revoke · token=<refresh-token>"

[[extra.views]]
name = "Architecture & scaling"
actors = ["browser", "ingress", "genesis", "permesi", "postgres", "openbao"]
doc = "docs/architecture.md"

[[extra.views.steps]]
title = "Route to the requested service"
from = "browser"
to = "ingress"
label = "Public HTTPS request"
replicas = [1, 1]
text = "Both APIs have public entry points. In the local stack, HAProxy routes by hostname and path to the web app, Genesis, or Permesi."
detail = "Example deployment: one replica in each service pool to start. Edge and core describe different responsibilities. Public avatar, profile.json and vCard routes proxy directly to Permesi."

[[extra.views.steps]]
title = "Add admission replicas"
from = "ingress"
to = "genesis"
label = "Admission traffic"
replicas = [3, 1]
text = "This example adds two Genesis replicas while leaving Permesi at one. Requests for admission can reach any replica in the Genesis pool."
detail = "Genesis checks the console client and records each issued token ID in the genesis database under genesis_runtime. Its Ed25519 signatures use OpenBao Transit."

[[extra.views.steps]]
title = "Grow the identity pool separately"
from = "ingress"
to = "permesi"
label = "Identity traffic"
replicas = [3, 2]
text = "Now add a second Permesi replica. The Genesis pool stays at three. Login, session, OAuth, and public identity traffic scale independently."
detail = "Shared SQL connections, transaction contention, and signing capacity constrain both pools. Avatar reads and uploads run on isolated concurrency pools."

[[extra.views.steps]]
title = "Continue a login on another replica"
from = "permesi"
to = "postgres"
label = "Consume saved exchange"
replicas = [3, 2]
text = "One Permesi replica can start a password or passkey exchange and another can finish it. Both use the same durable exchange record."
detail = "Permesi uses permesi_runtime in the permesi database for sealed exchanges, sessions, grants, and avatar metadata. Genesis has a separate database and role. Both obtain leased database credentials from OpenBao."

[[extra.views.steps]]
title = "Refresh core-approved keys"
from = "openbao"
to = "permesi"
label = "Approved key snapshot"
replicas = [3, 2]
text = "A background reader on each Permesi replica loads approved admission keys from core-controlled OpenBao. The request handler verifies each pass locally."
detail = "KV record: admission-authority\nVerification requires a current snapshot. An unknown key ID or expired snapshot fails locally. Genesis publishes /paserk.json for inspection."
+++

## One account. Two journeys.

**For individuals: own your identity.** Start in a clean personal account—no IAM jargon. Manage passkeys, MFA, and connected apps, optionally claim `/your-name`, and publish a universal avatar you control. [Public identity guide](https://github.com/permesi/permesi/blob/sandbox/docs/public-identity.md)

**For developers: build on the same account.** Every developer is also an individual. Open the Developer Console anytime to create organizations, projects, environments, applications, and OAuth 2.0 / OIDC clients—no second account required. [OAuth integration guide](https://github.com/permesi/permesi/blob/main/docs/oauth-foundation.md)

**Operate cleanly at scale.** Separate edge admission (Genesis) from core identity (Permesi), keep avatar binaries in S3-compatible object storage (AWS S3, RustFS, R2) via `s3m-core`, and keep authentication online even during storage outages. [Deployment guide](https://github.com/permesi/permesi/blob/main/SETUP.md)

## What you can build

- **Universal avatars & public cards.** Embed privacy-first avatars without email hashes, consume `/profile.json` and `/vcard`, and rely on immutable `public_id` URLs across username changes. [Public identity guide](https://github.com/permesi/permesi/blob/sandbox/docs/public-identity.md)
- **Sign in with passkeys & OPAQUE.** Offer discoverable WebAuthn passkeys, OPAQUE password sign-in, TOTP, hardware security keys, and recovery codes. [Authentication guide](https://github.com/permesi/permesi/blob/main/docs/mfa-lifecycle.md)
- **Multi-tenant OAuth & OIDC.** Register exact redirect URIs, issue S256 PKCE tokens, define scoped permissions per application, and let users inspect and revoke grants from Connected apps. [Resource lifecycle](https://github.com/permesi/permesi/blob/main/docs/resource-lifecycle.md)
