# permesi.com

The project homepage and documentation for [Permesi](https://github.com/permesi/permesi).

This site is served at `https://www.permesi.com`. The apex, `https://permesi.com`,
serves the application from the `permesi/permesi` repository, so link to
application pages with absolute URLs such as `https://permesi.com/login` and
`https://permesi.com/signup`, not `/login`.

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
guide is in [content/start-here.md](content/start-here.md). Each guide's
**Edit this page** link points to its Markdown source. Link to the application
or Helm repository for technical details already maintained there.

```sh
just check
just build
```

The static build is written to `public/`.

The [documentation source map](documentation-map.md) inventories upstream guides, diagrams, and API specifications and describes the proposed publishing workflow.

## Publish with Cloudflare Pages

GitHub Actions builds the site with the versions in `mise.toml`. Pushes to
`main` publish the contents of `public/` to `cf-pages`. Pushes to other source
branches, such as `develop`, publish to the shared `preview` branch. Every
preview publish replaces the previously published preview. The workflow creates
each output branch on its first successful publish. Push to `develop`, review
the Cloudflare preview, then merge into `main` to publish production.

After the first publish, connect this repository to a Cloudflare Pages project
using [Git integration](https://developers.cloudflare.com/pages/configuration/git-integration/).
Set the production branch to `cf-pages`, use `exit 0` as the build command,
and set the build output directory to `/` so Pages serves the branch root.
Under preview branch controls, allow only `preview` to get the shared
`preview.<project>.pages.dev` URL. Add `www.permesi.com` under **Custom
domains**. Attach the `permesi.com` apex to the application's Pages project instead.
