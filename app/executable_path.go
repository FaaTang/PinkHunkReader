package app

import (
	"crypto/sha256"
	"encoding/hex"
	"os"
	"path"
	"path/filepath"
	"runtime"
	"strings"
)

// normalizeExecutablePathForCompare returns a canonical form of exePath suitable
// for equality checks and instance keys.
//
//   - Existing paths are resolved through symlinks on the current OS.
//   - Both "\" and "/" are accepted so Windows-style paths compare correctly on
//     any host (and tests stay portable).
//   - Windows-style paths and macOS paths are compared case-insensitively.
func normalizeExecutablePathForCompare(exePath string) string {
	exePath = strings.TrimSpace(exePath)
	if exePath == "" {
		return ""
	}
	windowsStyle := runtime.GOOS == "windows" ||
		strings.Contains(exePath, `\`) ||
		(len(exePath) >= 2 && exePath[1] == ':')
	if windowsStyle {
		exePath = strings.ReplaceAll(exePath, `\`, `/`)
		exePath = strings.ToLower(path.Clean(exePath))
		return exePath
	}
	if resolved, err := filepath.EvalSymlinks(exePath); err == nil {
		exePath = resolved
	} else if abs, err := filepath.Abs(exePath); err == nil {
		exePath = abs
	}
	exePath = path.Clean(filepath.ToSlash(exePath))
	if runtime.GOOS == "darwin" {
		// Default macOS volumes are case-insensitive.
		exePath = strings.ToLower(exePath)
	}
	return exePath
}

// sameExecutablePath reports whether two paths point at the very same executable
// file. Unlike a bare file-name comparison this keeps side-by-side builds
// (for example build/bin/PinkHunkReader.app and /Applications/PinkHunkReader.app)
// apart so one can never hand off to or hijack the other.
func sameExecutablePath(ourExe, theirPath string) bool {
	a := normalizeExecutablePathForCompare(ourExe)
	b := normalizeExecutablePathForCompare(theirPath)
	return a != "" && a == b
}

// sameReaderExecutable is kept as the predicate used for PID-reuse checks.
func sameReaderExecutable(ourExe, theirPath string) bool {
	return sameExecutablePath(ourExe, theirPath)
}

// currentExecutablePath returns the path of the running binary, resolved when possible.
func currentExecutablePath() string {
	exe, err := os.Executable()
	if err != nil {
		return ""
	}
	return exe
}

// executableInstanceKey derives a short stable key from the executable's full path.
func executableInstanceKey(exePath string) string {
	normalized := normalizeExecutablePathForCompare(exePath)
	if normalized == "" {
		return ""
	}
	sum := sha256.Sum256([]byte(normalized))
	return hex.EncodeToString(sum[:8])
}
