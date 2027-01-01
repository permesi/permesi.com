default:
    @just --list

# Build the static site into public/. PERMESI_SITE_URL and PERMESI_APP_URL select the preview domains.
build:
    #!/usr/bin/env bash
    set -euo pipefail
    app_url="${PERMESI_APP_URL:-$(sed -n 's/^app = "\(.*\)"$/\1/p' zola.toml)}"
    [[ "$app_url" == https://* ]] || { echo "invalid app URL: '$app_url'" >&2; exit 1; }
    zola_args=()
    if [[ -n "${PERMESI_SITE_URL:-}" ]]; then
      zola_args+=(--base-url "$PERMESI_SITE_URL")
    fi
    PERMESI_APP_URL="$app_url" mise exec -- zola build "${zola_args[@]}"
    # Cloudflare Pages redirects for application paths requested on this site.
    printf '/%s %s 302\n' login "$app_url/login" signup "$app_url/signup" > public/_redirects

# Validate the site and its links.
check:
    mise exec -- zola check

# Serve the preview on port 1111 with live reload.
run:
    mise exec -- zola serve --interface 0.0.0.0
