+++
title = "Start here"
description = "Run Permesi locally, verify a test account, and claim the first platform operator."
insert_anchor_links = "none"

[extra]
eyebrow = "Local setup guide"
icon = "terminal"
+++

Rehearse the account and operator checks from [issue #21](https://github.com/permesi/permesi/issues/21) on your own machine before repeating them on Kubernetes. Start with a fresh checkout and use a disposable test account. The commands below target the `sandbox` branch, which contains the Mailpit and first-operator workflow used here.

## 1. Prepare the host

On Linux or macOS, install **Git, zsh, Podman, jq, curl, Python 3, a C compiler and linker**, and [mise](https://mise.jdx.dev/installing-mise.html). Use your OS package manager for the host packages. Run Podman as your own user. On macOS, also start a [Podman machine](https://docs.podman.io/en/latest/markdown/podman-machine.1.html). The app's mise configuration supplies Rust, Node.js, `just`, Herdr, OpenTofu, OpenBao, and `mkcert`. A system installation of tmux 3.2 or newer can serve as a fallback for Herdr.

From the directory where you keep source checkouts, run:

```sh
podman info
git clone --branch sandbox https://github.com/permesi/permesi.git
cd permesi
```

**Success.** `podman info` reaches the engine and reports rootless mode. Your terminal is in the application repository, where you can see `mise.toml` and `.justfile`. Run all remaining terminal commands from that root.

**If it fails.** Check your Podman machine or connection on macOS, or your user’s rootless Podman setup on Linux. If you already have a checkout, use a disposable checkout and ensure an existing Permesi stack is out of the way before taking its fixed ports.

## 2. Install tools and prepare the web build

From the application root, run:

```sh
mise trust
mise install
mise exec -- just web-setup
```

**Success.** The recipe installs the `wasm32-unknown-unknown` Rust target and makes Trunk available if it was missing. The console’s Node dependencies are installed later by `just web`.

**If it fails.** Check the first failing download or compiler message. Run `mise config ls` to confirm the checkout’s configuration applies. The remaining examples use `mise exec --` so they work without shell activation. See the [toolchain configuration](https://github.com/permesi/permesi/blob/sandbox/mise.toml) and [web recipes](https://github.com/permesi/permesi/blob/sandbox/.justfiles/web.just).

## 3. Run the preflight

From the application root, choose an unprivileged HTTPS port **before** running the preflight. Keep the same port through startup and the browser steps.

```sh
export PERMESI_HTTPS_PORT=8443
mise exec -- just doctor
```

**Success.** The settings show `PERMESI_HTTPS_PORT=8443`, the loopback bind address `127.0.0.1`, and a final **Ready** line. Review warnings about ports, network overlaps, Herdr or tmux, and local TLS even if the command exits successfully.

**If it fails.** Resolve any missing tools or port conflicts it reports. If the Genesis hostname fails the loopback check, add this entry to the host’s `/etc/hosts` with your normal administrator workflow, then rerun the preflight:

```text,name=/etc/hosts
127.0.0.1 permesi.localhost auth.permesi.localhost genesis.permesi.localhost
```

The [README quick start](https://github.com/permesi/permesi/blob/sandbox/README.md#quick-start-full-local-stack) runs `just doctor` before setting up port 443. [The doctor recipe](https://github.com/permesi/permesi/blob/sandbox/.justfiles/infra.just) can already fail at that point on Linux because binding 443 requires host configuration. Port 8443 avoids changing that setting.

## 4. Start the stack

From the application root in the same terminal, run:

```sh
mise exec -- just start
```

**Success.** The recipe starts the infrastructure (PostgreSQL, OpenBao, Mailpit, RustFS for S3 avatar storage, Jaeger, and HAProxy), prepares local TLS, then writes a private `.envrc` in the checkout before launching Genesis, Permesi, and the web app in Herdr or tmux. Look for **Wrote .envrc from OpenBao logs + dev endpoints.** The file holds the generated service configuration and credentials, including `PERMESI_OPERATOR_TOKEN` and the local `PERMESI_AVATAR_S3_*` settings. The service recipes load it automatically. Keep it private.

**If it fails.** Read the first failing recipe output. Infrastructure failure can occur before `.envrc` is written. If only infrastructure starts and the recipe prints service commands, run each of these in its own terminal at the application root:

```sh
mise exec -- just genesis
```

```sh
mise exec -- just permesi
```

```sh
mise exec -- just web
```

Allow time for the initial Rust and web builds. Keep local development on loopback. For a remote machine, follow the [SSH forwarding instructions](https://github.com/permesi/permesi/blob/sandbox/README.md#remote-vm-development).

## 5. Check health through HTTPS

From another terminal at the application root, run:

```sh
mise exec -- just status
curl --fail --silent --show-error https://genesis.permesi.localhost:8443/health
curl --fail --silent --show-error https://auth.permesi.localhost:8443/health
```

**Success.** `just status` reports the containers, PostgreSQL schema, unsealed OpenBao, healthy Mailpit, healthy RustFS (`permesi-avatars` bucket), and both services as healthy. Both HTTPS endpoints return JSON with `"status":"ok"`. In your browser, open the app and the mail inbox:

| Service | Local address |
| --- | --- |
| Web app | [https://permesi.localhost:8443](https://permesi.localhost:8443) |
| Genesis health | [https://genesis.permesi.localhost:8443/health](https://genesis.permesi.localhost:8443/health) |
| Permesi health | [https://auth.permesi.localhost:8443/health](https://auth.permesi.localhost:8443/health) |
| Mailpit inbox | [http://127.0.0.1:8025](http://127.0.0.1:8025) |
| RustFS S3 API (avatars) | `http://127.0.0.1:9000` (bucket `permesi-avatars`) |

Mailpit also listens for SMTP at `127.0.0.1:1025`. It captures test mail locally.

**If it fails.** For an unhealthy service, check its pane or run `mise exec -- just logs genesis`, `mise exec -- just logs permesi`, or `mise exec -- just logs web` from the application root. If the backend checks pass but the HTTPS URLs fail, check the HAProxy port, loopback resolution, or local certificate trust. For a trust error, use `mise exec -- mkcert -install` and restart the browser. If curl uses a separate trust store, add `--cacert certs/mkcert-root.pem` from the application root.

The [status recipe](https://github.com/permesi/permesi/blob/sandbox/.justfiles/infra.just) checks Genesis and Permesi directly on ports 8000 and 8001 using their backend CAs. The two curl commands and the console visit also exercise [HAProxy’s browser-facing routes](https://github.com/permesi/permesi/blob/sandbox/config/haproxy/haproxy.cfg).

## 6. Register a test account

In your browser, open [the signup page](https://permesi.localhost:8443/signup). Enter `operator@example.test`, choose a test password of at least 12 characters, confirm it, and select **Create account**. Keep that browser profile open for the next step.

**Success.** The page asks you to check your email and open the link in this browser.

**If it fails.** Check the password confirmation and use the exact synthetic address above. If the console loads but signup errors, rerun both HTTPS health checks and inspect the Genesis and Permesi logs. The [signup UI source](https://github.com/permesi/permesi/blob/sandbox/apps/web/src/routes/signup.rs) shows the form rules.

## 7. Verify and sign in

Open [Mailpit](http://127.0.0.1:8025) in the **same browser profile** you used to sign up. Open the newest verification message for `operator@example.test`. Follow the link, select **Verify email**, then choose **Continue to sign in**.

On the sign-in page, select **Use password instead**, enter the same test email and password, and select **Continue with password**.

**Success.** The verification page confirms your email address. Signing in opens your account page (`/account`), where you can manage your security settings and choose whether to publish a profile or avatar. Claim operator access in the next step to manage applications and their OAuth clients.

**If it fails.** If the message is missing, check Mailpit’s status and Permesi’s logs for SMTP or outbox errors. If the link fails, confirm the original profile and the exact HTTPS hostname and port. The [registration reference](https://github.com/permesi/permesi/blob/sandbox/docs/registration-security.md) explains why the link needs the signup browser and can only be used once.

## 8. Claim the first operator

While signed in, open [Admin Claim](https://permesi.localhost:8443/console/admin/claim). In a private editor, open the application checkout’s `.envrc`. Copy the value of `PERMESI_OPERATOR_TOKEN` without the surrounding quotes, paste it into **OpenBao token**, and select **Bootstrap operator**.

**Success.** The console says **Claimed successfully. You are now a platform operator.** Select **Go Admin** to open the platform admin area.

**If it fails.** If the token has expired, mint a fresh one from the application root in a private terminal and use the new value:

```sh
mise exec -- just operator-token
```

If the claim button is missing, confirm you’re signed in to the right checkout. Bootstrap closes once the first operator is assigned. An existing operator uses **Elevate** for a temporary admin session. See [Initial Platform Bootstrap](https://github.com/permesi/permesi/blob/sandbox/SETUP.md#7-initial-platform-bootstrap).

To test an OpenID Connect integration on your new instance, follow [Connect your first app](https://github.com/permesi/permesi/blob/sandbox/docs/connect-your-first-app.md).

## Next step: Kubernetes rehearsal

Repeat the journey in an empty, disposable Kubernetes environment with external PostgreSQL and OpenBao and a private Mailpit relay. Follow [issue #21](https://github.com/permesi/permesi/issues/21), the [application setup guide](https://github.com/permesi/permesi/blob/sandbox/SETUP.md), and the [Helm candidate procedure](https://github.com/permesi/permesi-helm/blob/sandbox/docs/install-guide.md#qualifying-candidate-application-images). Use matching application images and SQL, and record the application and Helm commits, all three image digests, the OpenBao authentication mode, and the result of each check.
