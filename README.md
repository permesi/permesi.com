# permesi.com

The project homepage and documentation for [Permesi](https://github.com/permesi/permesi).

This site is served at `https://www.permesi.com`. The apex, `https://permesi.com`,
serves the application from the `permesi/permesi` repository, so link to
application pages with absolute URLs such as `https://permesi.com/login` and
`https://permesi.com/signup`. The base is `extra.app` in `zola.toml`. The
`develop` preview sets `PERMESI_SITE_URL=https://www.permesi.dev` for site URLs
and `PERMESI_APP_URL=https://permesi.dev` for application links.
`just build` also writes `public/_redirects`,
which sends `/login` and `/signup` on this site to the same application.

## Preview locally

From this repository, use [mise](https://mise.jdx.dev/installing-mise.html) to install the pinned versions of Just and Zola.

```sh
mise trust
mise install
just run
```

The preview listens on all interfaces and defaults to port 1111. From your
laptop, use the VM's hostname or IP address and the port Zola prints after
`bound to`. If port 1111 is busy, Zola picks another port.
If mise is not activated in your shell, use `mise exec -- just run`.

## Edit the site

The homepage is in [content/_index.md](content/_index.md) and the operator
guide is in [content/start-here.md](content/start-here.md). The
[sign-in providers guide](content/docs/sign-in-providers.md) is imported at
a pinned application revision and published at `/docs/sign-in-providers/` on
both site domains.

The landing page screenshots in `static/product/` come from the compiled core
console at revision `0803e8dd` with synthetic browser-test fixtures. Refresh the
light and dark WebP versions at both viewport sizes when those screens change.
See [technology artwork credits](static/technology/CREDITS.txt) for the Rust marks.

```sh
just check
just build
```

The static build is written to `public/`.

The [documentation source map](documentation-map.md) inventories upstream guides, diagrams, and API specifications and describes the proposed publishing workflow.

## Publish with Cloudflare Pages

GitHub Actions builds the site with the versions in `mise.toml`. Pushes to
`main` publish the contents of `public/` to `cf-pages`, served at
`https://www.permesi.com`. Pushes to `develop` publish to `preview`, served at
`https://www.permesi.dev`. Other branches are not published. The workflow creates
each output branch on its first successful publish. Push to `develop`, review
`www.permesi.dev`, then merge into `main` to publish production.

After the first publish, connect this repository to a Cloudflare Pages project
using [Git integration](https://developers.cloudflare.com/pages/configuration/git-integration/).
Set the production branch to `cf-pages`, use `exit 0` as the build command,
and set the build output directory to `/` so Pages serves the branch root.
Under preview branch controls, allow only `preview` to get the shared
`preview.<project>.pages.dev` URL. Add `www.permesi.com` under **Custom
domains**. Add `www.permesi.dev` there too, and point its proxied CNAME record at
`preview.<project>.pages.dev` so it serves the preview instead of production. Attach the `permesi.com` apex to the application's Pages project instead.
