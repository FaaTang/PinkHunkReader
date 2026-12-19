package app

import (
	"os"
	"path/filepath"
	"runtime"
	"testing"
)

func TestSameExecutablePathKeepsSideBySideBuildsApart(t *testing.T) {
	installed := `/Applications/PinkHunkReader.app/Contents/MacOS/PinkHunkReader`
	dev := `/Users/dev/PinkHunkReader/build/bin/PinkHunkReader.app/Contents/MacOS/PinkHunkReader`
	if sameExecutablePath(installed, dev) {
		t.Fatal("installed and dev executables must not be treated as the same file")
	}
	if !sameExecutablePath(installed, installed) {
		t.Fatal("same path must match itself")
	}
	if sameExecutablePath(installed, "") || sameExecutablePath("", installed) {
		t.Fatal("empty path must never match")
	}
}

func TestExecutableInstanceKeyStableAndDistinct(t *testing.T) {
	installed := `/Applications/PinkHunkReader.app/Contents/MacOS/PinkHunkReader`
	dev := `/Users/dev/PinkHunkReader/build/bin/PinkHunkReader.app/Contents/MacOS/PinkHunkReader`
	a1 := executableInstanceKey(installed)
	a2 := executableInstanceKey(installed)
	b := executableInstanceKey(dev)
	if a1 == "" || b == "" {
		t.Fatalf("empty key: %q %q", a1, b)
	}
	if a1 != a2 {
		t.Fatalf("key not stable: %q vs %q", a1, a2)
	}
	if a1 == b {
		t.Fatalf("installed and dev share key %q", a1)
	}
}

func TestSameExecutablePathResolvesSymlinks(t *testing.T) {
	if runtime.GOOS == "windows" {
		t.Skip("symlink creation may require privileges on windows")
	}
	dir := t.TempDir()
	realExe := filepath.Join(dir, "PinkHunkReader")
	if err := os.WriteFile(realExe, []byte("#!/bin/sh\n"), 0o700); err != nil {
		t.Fatal(err)
	}
	link := filepath.Join(dir, "PinkHunkReader-link")
	if err := os.Symlink(realExe, link); err != nil {
		t.Skipf("symlink unsupported: %v", err)
	}
	if !sameExecutablePath(realExe, link) {
		t.Fatalf("symlink %q should resolve to %q", link, realExe)
	}
	other := filepath.Join(dir, "OtherApp")
	if err := os.WriteFile(other, []byte("#!/bin/sh\n"), 0o700); err != nil {
		t.Fatal(err)
	}
	if sameExecutablePath(realExe, other) {
		t.Fatal("different files must not match")
	}
}

func TestPrepareInstanceStateDirIsolatesAndMigratesLegacy(t *testing.T) {
	base := t.TempDir()
	legacyManifest := filepath.Join(base, windowsManifestName)
	if err := os.WriteFile(legacyManifest, []byte(`{"version":1,"windows":[{"id":"keep-me","pid":0}]}`), 0o600); err != nil {
		t.Fatal(err)
	}
	legacySessions := filepath.Join(base, sessionsDirName)
	if err := os.MkdirAll(legacySessions, 0o700); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(legacySessions, "keep-me.json"), []byte(`{"version":2}`), 0o600); err != nil {
		t.Fatal(err)
	}

	installed := filepath.Join(t.TempDir(), "Applications", "PinkHunkReader.app", "Contents", "MacOS", "PinkHunkReader")
	dev := filepath.Join(t.TempDir(), "build", "bin", "PinkHunkReader.app", "Contents", "MacOS", "PinkHunkReader")

	installedDir := prepareInstanceStateDir(base, installed)
	devDir := prepareInstanceStateDir(base, dev)
	if installedDir == base || devDir == base {
		t.Fatalf("expected instance dirs, got installed=%q dev=%q", installedDir, devDir)
	}
	if installedDir == devDir {
		t.Fatalf("different executables must get isolated state dirs: %q", installedDir)
	}
	// Legacy state was copied into each instance dir on first use.
	for _, dir := range []string{installedDir, devDir} {
		raw, err := os.ReadFile(filepath.Join(dir, windowsManifestName))
		if err != nil || string(raw) == "" {
			t.Fatalf("legacy manifest not migrated into %q: %v", dir, err)
		}
		if _, err := os.Stat(filepath.Join(dir, sessionsDirName, "keep-me.json")); err != nil {
			t.Fatalf("legacy session not migrated into %q: %v", dir, err)
		}
	}
	// Migration must not overwrite instance-local data on later calls.
	if err := os.WriteFile(filepath.Join(installedDir, windowsManifestName), []byte(`{"version":1,"windows":[]}`), 0o600); err != nil {
		t.Fatal(err)
	}
	if got := prepareInstanceStateDir(base, installed); got != installedDir {
		t.Fatalf("expected cached dir %q, got %q", installedDir, got)
	}
	raw, _ := os.ReadFile(filepath.Join(installedDir, windowsManifestName))
	if string(raw) != `{"version":1,"windows":[]}` {
		t.Fatalf("instance manifest overwritten by migration: %s", raw)
	}
}
