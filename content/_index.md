+++
title = "One door to your apps."
description = "Authentication, authorization, and identity for your applications. Connect them with OpenID Connect, decide who can sign in, and let users choose what to share."

[extra]
default_experience = "applications"

[[extra.capabilities]]
icon = "permesi"
title = "Passwordless sign-in"
description = "Use WebAuthn passkeys or sign in with a provider your operator has configured."

[[extra.capabilities]]
icon = "genesis"
title = "Explicit access control"
description = "Set who can sign in to each application and what permissions its clients can request."

[[extra.capabilities]]
icon = "server"
title = "Own your infrastructure"
description = "Host the console, identity core, and Genesis admission service on infrastructure you control."

[[extra.capabilities]]
icon = "network"
title = "Built on open standards"
description = "Connect existing clients with OAuth 2.0 and OpenID Connect, including discovery and Authorization Code with PKCE."

[[extra.capabilities]]
icon = "eye-off"
title = "Private by default"
description = "Public profiles and avatars are off by default. People can review and revoke the access they grant to apps."

[[extra.capabilities]]
icon = "scale"
title = "Permissively licensed"
description = "Inspect, adapt, and deploy Permesi under the BSD 3-Clause license."

[[extra.experiences]]
id = "sign-in"
icon = "permesi"
tab = "Authentication"
title = "Give people a familiar way to sign in."
description = "Use a passkey or a configured provider such as Google, GitHub, or an OpenID Connect server. Password sign-in is also available."
link = "Configure sign-in providers"
alt = "Permesi sign-in page showing an email field, Use passkey, Use password instead, and Continue with Google."
wide_size = [448, 437]
narrow_size = [350, 413]

[[extra.experiences]]
id = "applications"
icon = "app"
tab = "Application management"
title = "Decide who can use each app."
description = "Platform operators register OAuth clients, set callback URLs and scopes, and choose whether an app is open to everyone or only to people they assign."
link = "Connect your first app"
doc = "docs/connect-your-first-app.md"
alt = "The access settings for an example application, with Only people I add selected and tabs for clients and scopes."
wide_size = [760, 432]
narrow_size = [376, 518]

[[extra.experiences]]
id = "account"
icon = "browser"
tab = "Personal identity"
title = "Make granted access visible."
description = "People can manage their account and passkeys, see what each connected app can access, and revoke access from the same account."
link = "Open Connected apps"
path = "/account/apps"
alt = "Permesi Connected apps screen showing a connected application, its granted permissions, and a Revoke access button."
wide_size = [772, 500]
narrow_size = [376, 520]

[extra.snippets]
avatar = '''
```html
<img
  src="https://avatars.permesicontent.com/a/0195c7a0-0000-4000-8000-000000000001?s=128"
  alt="Alice Example"
  width="128"
  height="128"
/>
```
'''
profile = '''
```sh
curl -sS https://permesi.com/alice/profile.json
```

```json
{
  "version": "1",
  "public_id": "0195c7a0-0000-4000-8000-000000000001",
  "username": "alice",
  "display_name": "Alice Example",
  "headline": "Software engineer",
  "profile_url": "https://permesi.com/0195c7a0-0000-4000-8000-000000000001",
  "avatar_url": "https://avatars.permesicontent.com/a/0195c7a0-0000-4000-8000-000000000001?s=256",
  "links": [{ "label": "Website", "url": "https://alice.example" }]
}
```
'''
discovery = '''
```sh
# Standard OpenID Connect discovery
curl -sS https://auth.permesi.com/.well-known/openid-configuration
```
'''
quickstart = '''
```sh
export PERMESI_HTTPS_PORT=8443
mise exec -- just doctor
mise exec -- just start
```
'''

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
name = "OAuth & OpenID Connect"
actors = ["app", "browser", "permesi"]
doc = "docs/oauth-foundation.md"

[[extra.views.steps]]
title = "Discover the issuer"
from = "app"
to = "permesi"
label = "Issuer metadata"
text = "A confidential client such as the Better Auth example reads Permesi’s discovery document to find the authorization, token, and signing-key endpoints."
detail = '''
```http
GET /.well-known/openid-configuration HTTP/1.1
```

The app is configured with the expected HTTPS issuer. Its public signing keys are at `/.well-known/jwks.json`.
'''

[[extra.views.steps]]
title = "Open the authorization request"
from = "browser"
to = "permesi"
label = "Authorize with PKCE"
text = "The app sends the browser to Permesi. Permesi checks the client, exact callback URL, scopes, and S256 challenge, then saves the request across login."
detail = '''
```http
GET /authorize HTTP/1.1
```

The query includes `response_type=code`, `scope=openid profile email`, and `code_challenge_method=S256`. The client supplies the code challenge, state, and nonce for this sign-in.
'''

[[extra.views.steps]]
title = "Sign in and approve access"
from = "browser"
to = "permesi"
label = "Consent decision"
text = "Permesi resumes the request after sign-in and asks for consent when needed. You can later revoke the grant under Connected apps."
detail = "Permesi checks the session, form protection, and whether this account may sign in to the application."

[[extra.views.steps]]
title = "Redirect with a one-time code"
from = "permesi"
to = "browser"
label = "Callback redirect"
text = "Permesi sends the browser back to the registered app callback. The browser carries a one-time authorization code and the state used to correlate the request."
detail = '''
```http
HTTP/1.1 303 See Other
Location: https://app.example/api/auth/callback/permesi?code=<code>&state=<state>&iss=<issuer>
```

The app checks the returned state before redemption.
'''

[[extra.views.steps]]
title = "Deliver the callback"
from = "browser"
to = "app"
label = "Code and state"
text = "Your browser follows the redirect to the app. The app matches the returned state to the sign-in it started before it sends the code to Permesi."
detail = '''
```http
GET /api/auth/callback/permesi?code=<code>&state=<state>&iss=<issuer> HTTP/1.1
```

The Better Auth fixture rejects a changed state before token exchange.
'''

[[extra.views.steps]]
title = "Exchange the code on the server"
from = "app"
to = "permesi"
label = "Code + verifier"
text = "The app server authenticates to Permesi and sends the code and original verifier. Permesi checks the binding and consumes the code once."
detail = '''
```http
POST /token HTTP/1.1
Authorization: Basic <client-credentials>
Content-Type: application/x-www-form-urlencoded

grant_type=authorization_code&code=<code>&redirect_uri=<redirect-uri>&code_verifier=<verifier>
```
'''

[[extra.views.steps]]
title = "Verify identity and use access"
from = "permesi"
to = "app"
label = "ID and access tokens"
text = "The app verifies the ID token for this sign-in. It can use the separate access token to request approved profile information and then create its own app session."
detail = 'The Better Auth fixture validates the signed ID token and nonce. It calls `/userinfo` with `Authorization: Bearer <access-token>`. Published profile and picture claims are released only when both scope and publication allow.'

[[extra.views.steps]]
title = "Renew or end offline access"
from = "app"
to = "permesi"
label = "Optional refresh"
text = "An app granted offline access can rotate its refresh token. It can also revoke the refresh-token family when continued access is no longer needed."
detail = 'Issuance requires `openid offline_access`, a nonce, explicit `prompt=consent`, and an allowed grant. Send `grant_type=refresh_token` to `POST /token`, or send `token=<refresh-token>` to `POST /revoke` to end access.'

[[extra.views]]
name = "Universal avatars & S3"
actors = ["app", "permesi", "postgres", "storage", "browser"]
doc = "docs/public-identity.md"

[[extra.views.steps]]
title = "Embed without API keys"
from = "app"
to = "permesi"
label = "Request public avatar"
text = "A website embeds a published avatar using a stable public ID. An ordinary image tag is enough."
detail = '''
```http
GET /a/<public-id>?s=128 HTTP/1.1
Host: avatars.permesicontent.com
```

Permesi serves 64, 128, 256, and 512 px variants.
'''

[[extra.views.steps]]
title = "Enforce privacy and ETags"
from = "permesi"
to = "postgres"
label = "Check visibility & prefix"
text = "Permesi checks that avatar_public is enabled, reads the active versioned S3 prefix and SHA-256 ETag, and short-circuits conditional 304 requests before touching object storage."
detail = 'PostgreSQL stores metadata and versioned prefixes such as `avatars/<public_id>/<avatar_version>`. If `avatar_public` is false, Permesi serves a deterministic fallback SVG or answers `404` with `?d=404`.'

[[extra.views.steps]]
title = "Fetch from private S3 via s3m-core"
from = "permesi"
to = "storage"
label = "Signed GetObject"
text = "Permesi fetches the requested WebP variant from a private S3-compatible bucket using s3m-core."
detail = "Permesi enforces public visibility. Avatar traffic uses separate concurrency limits from interactive sign-in and account management."

[[extra.views.steps]]
title = "Deliver with CDN-friendly headers"
from = "permesi"
to = "browser"
label = "Cacheable WebP response"
text = "Permesi returns a WebP without image metadata. After you turn off visibility, browsers and shared caches may display the previous image until it expires."
detail = '''
```http
HTTP/1.1 200 OK
Content-Type: image/webp
Cache-Control: public, max-age=300, stale-while-revalidate=60
Cross-Origin-Resource-Policy: cross-origin
```
'''

[[extra.views]]
name = "Edge admission"
actors = ["genesis", "browser", "permesi"]
doc = "docs/architecture.md"

[[extra.views.steps]]
title = "Ask for admission"
from = "browser"
to = "genesis"
label = "Request a pass"
text = "Before starting password sign-in, the web app asks Genesis for a pass. This short-lived admission credential lets the browser submit a protected request."
detail = '''
```http
GET /token?client_id=<console-client-id> HTTP/1.1
```

Genesis checks the registered client, records the token ID in its database, and asks OpenBao Transit to sign.
'''

[[extra.views.steps]]
title = "Return the signed pass"
from = "genesis"
to = "browser"
label = "Signed admission pass"
text = "Genesis sends the pass back to the browser. At this point the user still needs to prove who they are."
detail = '''
```json
{ "token": "<admission-pass>" }
```

The PASETO `v4.public` credential identifies an admitted request. Permesi authenticates the user and issues the identity session.
'''

[[extra.views.steps]]
title = "Start a separate login request"
from = "browser"
to = "permesi"
label = "Pass + login request"
text = "The browser contacts Permesi directly with the pass and the first OPAQUE password message. Genesis has finished its part in this request."
detail = '''
```http
POST /v1/auth/opaque/login/start HTTP/1.1
X-Permesi-Zero-Token: <admission-pass>
```

The browser performs the password computation locally.
'''

[[extra.views.steps]]
title = "Check admission and begin sign-in"
from = "permesi"
to = "browser"
label = "Password challenge"
text = "Permesi checks the pass against its fresh local key snapshot, saves the pending exchange, and returns a password challenge. The browser still has to finish the proof."
detail = '`POST /v1/auth/opaque/login/finish` uses a fresh admission credential. Permesi verifies the proof and account state before issuing a session or an MFA challenge. OAuth and existing-session endpoints apply their own checks.'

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
detail = 'Genesis checks the console client and records each issued token ID in the `genesis` database under `genesis_runtime`. Its Ed25519 signatures use OpenBao Transit.'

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
detail = 'Permesi uses `permesi_runtime` in the `permesi` database for sealed exchanges, sessions, grants, and avatar metadata. Genesis has a separate database and role. Both obtain leased database credentials from OpenBao.'

[[extra.views.steps]]
title = "Refresh core-approved keys"
from = "openbao"
to = "permesi"
label = "Approved key snapshot"
replicas = [3, 2]
text = "A background reader on each Permesi replica loads approved admission keys from core-controlled OpenBao. The request handler verifies each pass locally."
detail = 'Verification requires a current snapshot of `admission-authority`. An unknown key ID or expired snapshot fails locally. Genesis publishes `/paserk.json` for inspection.'
+++
