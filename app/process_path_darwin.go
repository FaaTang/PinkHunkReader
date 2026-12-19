//go:build darwin

package app

import (
	"bytes"
	"fmt"

	"golang.org/x/sys/unix"
)

// processExecutablePath returns the executable path of pid using the
// kern.procargs2 sysctl: [int32 argc][exec_path\0][padding...][argv...][env...].
func processExecutablePath(pid int) (string, error) {
	if pid <= 0 {
		return "", fmt.Errorf("invalid pid: %d", pid)
	}
	raw, err := unix.SysctlRaw("kern.procargs2", pid)
	if err != nil {
		return "", err
	}
	if len(raw) < 4 {
		return "", fmt.Errorf("kern.procargs2 too short for pid %d", pid)
	}
	// The first 4 bytes are argc (little-endian on darwin/amd64 and darwin/arm64).
	rest := raw[4:]
	end := bytes.IndexByte(rest, 0)
	if end <= 0 {
		return "", fmt.Errorf("executable path missing for pid %d", pid)
	}
	return string(rest[:end]), nil
}
