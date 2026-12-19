//go:build !windows

package app

import (
	"errors"
	"os"
	"strings"
	"syscall"
)

// errProcessExecutablePathUnsupported is returned on platforms where we do not
// know how to map a PID to its executable path (outside darwin/linux).
var errProcessExecutablePathUnsupported = errors.New("process executable path lookup unsupported on this platform")

// processAlive reports whether pid is a live process running THIS executable.
//
// Checking the full executable path (not just that the PID exists) is what lets
// a development build and an installed build run side by side: a PID recorded
// by another build is not treated as "our" live window and is never handed off to.
func processAlive(pid int) bool {
	if pid <= 0 {
		return false
	}
	p, err := os.FindProcess(pid)
	if err != nil {
		return false
	}
	// Signal 0 only probes for existence/permission.
	if err := p.Signal(syscall.Signal(0)); err != nil {
		return false
	}
	if pid == os.Getpid() {
		return true
	}
	ourExe, err := os.Executable()
	if err != nil || strings.TrimSpace(ourExe) == "" {
		// Cannot verify our own path; fall back to the PID-existence answer.
		return true
	}
	theirExe, err := processExecutablePath(pid)
	if err != nil {
		if errors.Is(err, errProcessExecutablePathUnsupported) {
			return true
		}
		return false
	}
	if strings.TrimSpace(theirExe) == "" {
		return false
	}
	return sameExecutablePath(ourExe, theirExe)
}
