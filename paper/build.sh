#!/bin/sh
# Build travelling-plumber.pdf from the Markdown source (needs pandoc and Chromium).
set -e
cd "$(dirname "$0")"
pandoc travelling-plumber.md -s --mathml --css style.css --embed-resources -o travelling-plumber.html
"${CHROME:-chromium}" --headless --no-sandbox --disable-gpu --no-pdf-header-footer --print-to-pdf=travelling-plumber.pdf travelling-plumber.html
