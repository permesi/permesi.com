+++
title = "Identity, designed to scale."
description = "Add sign-in, passkeys, and access management to your applications. Permesi separates edge admission from core identity, with services designed to scale independently."

[extra.actors]
browser = ["Browser", "Web console"]
app = ["Client app", "App server"]
genesis = ["Genesis", "Edge admission"]
permesi = ["Permesi", "Identity core"]
ingress = ["Ingress", "HTTPS routing"]
postgres = ["PostgreSQL", "Durable state"]
openbao = ["OpenBao", "Key custody"]

[[extra.views]]
name = "How it works"
actors = ["genesis", "browser", "permesi"]
doc = "docs/architecture.md"

[[extra.views.steps]]
title = "Ask for admission"
from = "browser"
to = "genesis"
label = "Request a pass"
text = "Before starting password sign-in, the web console asks Genesis for a pass. This short-lived admission credential lets the browser submit a protected request."
detail = "GET /token?client_id=<console-client-id>\nGenesis checks the registered console client, records the token ID in its database, and asks OpenBao Transit to sign."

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
name = "Architecture & scaling"
actors = ["browser", "ingress", "genesis", "permesi", "postgres", "openbao"]
doc = "docs/architecture.md"

[[extra.views.steps]]
title = "Route to the requested service"
from = "browser"
to = "ingress"
label = "Public HTTPS request"
replicas = [1, 1]
text = "Both APIs have public entry points. In the local stack, HAProxy routes by hostname to the console, Genesis, or Permesi."
detail = "Example deployment: one replica in each service pool to start. Edge and core describe different responsibilities. The core API is reachable by browsers and client apps."

[[extra.views.steps]]
title = "Add admission replicas"
from = "ingress"
to = "genesis"
label = "Admission traffic"
replicas = [3, 1]
text = "This example adds two Genesis replicas while leaving Permesi at one. Requests for admission can reach any replica in the Genesis pool."
detail = "Genesis checks the console client and records each issued token ID in the genesis database under genesis_runtime. Its Ed25519 signatures use OpenBao Transit. Database writes and signing capacity still matter."

[[extra.views.steps]]
title = "Grow the identity pool separately"
from = "ingress"
to = "permesi"
label = "Identity traffic"
replicas = [3, 2]
text = "Now add a second Permesi replica. The Genesis pool stays at three. Login, session, and OAuth traffic reach the identity pool independently."
detail = "These are illustrative counts. Shared SQL connections, transaction contention, and signing capacity constrain both pools. The diagram makes no throughput estimate."

[[extra.views.steps]]
title = "Continue a login on another replica"
from = "permesi"
to = "postgres"
label = "Consume saved exchange"
replicas = [3, 2]
text = "One Permesi replica can start a password or passkey exchange and another can finish it. Both use the same durable exchange record."
detail = "Permesi uses permesi_runtime in the permesi database for sealed exchanges, sessions, grants, and one-time codes. Genesis has a separate database and role. Both obtain leased database credentials from OpenBao."

[[extra.views.steps]]
title = "Refresh core-approved keys"
from = "openbao"
to = "permesi"
label = "Approved key snapshot"
replicas = [3, 2]
text = "A background reader on each Permesi replica loads approved admission keys from core-controlled OpenBao. The request handler verifies each pass locally."
detail = "KV record: admission-authority\nVerification requires a current snapshot. An unknown key ID or expired snapshot fails locally. Genesis publishes /paserk.json for inspection."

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
text = "After user authentication, Permesi resumes the request and presents the requested access. The user can approve it for this app."
detail = "GET /authorize/resume?request_id=<request-id>\nPOST /authorize/consent\nPermesi checks the session, form protection, membership, and grant context. Protected login routes use Genesis admission as shown in How it works."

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
detail = "The Better Auth fixture validates the signed ID token and nonce. It calls /userinfo with Authorization: Bearer <access-token>. Its protected /done page checks the app’s own session cookie."

[[extra.views.steps]]
title = "Renew or end offline access"
from = "app"
to = "permesi"
label = "Optional refresh"
text = "An app granted offline access can rotate its refresh token. It can also revoke the refresh-token family when continued access is no longer needed."
detail = "Optional branch beyond the Better Auth example. Issuance requires openid offline_access, a nonce, explicit prompt=consent, and an allowed grant.\nPOST /token · grant_type=refresh_token\nPOST /revoke · token=<refresh-token>"
+++

## Admission at the edge. Identity in the core.

**Genesis admits a request.** It issues a short-lived credential and records its issuance. The browser carries that credential to Permesi when it starts a protected identity operation. [Genesis service guide](https://github.com/permesi/permesi/blob/main/services/genesis/README.md)

**Permesi authenticates the person.** It verifies admission locally and owns the user, session, and grant decisions. Shared PostgreSQL records let a different replica finish the exchange. [Identity architecture](https://github.com/permesi/permesi/blob/main/docs/architecture.md)

**Operate each pool independently.** Add replicas where admission or identity work needs capacity. Size PostgreSQL and OpenBao for the writes, reads, and signatures behind both pools. [Deployment guide](https://github.com/permesi/permesi/blob/main/SETUP.md)

## What you can build

- **Sign in with a passkey or password.** Offer discoverable WebAuthn passkeys and OPAQUE password sign-in. Add TOTP, security keys, and recovery codes for MFA. [Authentication guide](https://github.com/permesi/permesi/blob/main/docs/mfa-lifecycle.md)
- **Connect an application.** Register an exact redirect URI, request scopes, and exchange an authorization code using S256 PKCE. [OAuth integration guide](https://github.com/permesi/permesi/blob/main/docs/oauth-foundation.md)
- **Manage tenant access.** Organize applications by project and environment, and check organization membership when granting access. [Resource lifecycle](https://github.com/permesi/permesi/blob/main/docs/resource-lifecycle.md)
