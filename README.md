# permesi.com

The project homepage and documentation for [Permesi](https://github.com/permesi/permesi).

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
