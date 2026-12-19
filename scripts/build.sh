#!/usr/bin/env bash
# Build PinkHunkReader with version metadata injected from git.
#
# Plain `wails build` leaves app.AppVersion at its default "0.0.0", which makes
# the in-app update check unreliable for local builds. This wrapper derives the
# version from `git describe` (override with PINKHUNK_READER_VERSION) and passes
# it through -ldflags, the same way the release workflow does.
#
# Usage: ./scripts/build.sh [any extra `wails build` flags, e.g. -platform darwin/arm64]
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [ -n "${PINKHUNK_READER_VERSION:-}" ]; then
  VERSION="$PINKHUNK_READER_VERSION"
else
  VERSION="$(git describe --tags --dirty --always 2>/dev/null || true)"
fi
VERSION="${VERSION#v}"
if [ -z "$VERSION" ]; then
  VERSION="0.0.0"
fi
BUILD_TIME="$(date -u +%Y-%m-%dT%H:%M:%SZ)"

for arg in "$@"; do
  case "$arg" in
    -ldflags|-ldflags=*)
      echo "scripts/build.sh: do not pass -ldflags yourself; version flags are managed here." >&2
      exit 2
      ;;
  esac
done

PKG="github.com/FaaTang/PinkHunkReader/app"
LDFLAGS="-s -w -X ${PKG}.AppVersion=${VERSION} -X ${PKG}.AppBuildTime=${BUILD_TIME}"

echo "Building PinkHunkReader ${VERSION} (${BUILD_TIME})"
exec wails build "$@" -ldflags "$LDFLAGS"
