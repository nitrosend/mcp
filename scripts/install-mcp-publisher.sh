#!/usr/bin/env bash
# Installs the pinned MCP Registry publisher (linux amd64) into the current
# directory. To upgrade, take both values from the registry release's
# registry_<version>_checksums.txt.
set -euo pipefail

version="v1.8.23"
sha256="d338561760933e87af6dfce4673b0b9e76d2bb7b954f8d090a9285a77a2d449c"
archive="mcp-publisher_linux_amd64.tar.gz"

curl --fail --location --silent --show-error --output "$archive" \
  "https://github.com/modelcontextprotocol/registry/releases/download/${version}/${archive}"
echo "${sha256}  ${archive}" | sha256sum --check --quiet
tar xzf "$archive" mcp-publisher
rm -f "$archive"
