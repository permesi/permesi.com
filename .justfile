default:
    @just --list

# Build the static site into public/.
build:
    mise exec -- zola build

# Validate the site and its links.
check:
    mise exec -- zola check

# Serve the preview on port 1111 with live reload.
run:
    mise exec -- zola serve --interface 0.0.0.0
