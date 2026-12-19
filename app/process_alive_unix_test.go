//go:build !windows

package app

import (
	"os"
	"os/exec"
	"testing"
)

func TestProcessAliveRejectsOtherExecutable(t *testing.T) {
	cmd := exec.Command("sleep", "10")
	if err := cmd.Start(); err != nil {
		t.Skipf("cannot start sleep: %v", err)
	}
	defer func() {
		_ = cmd.Process.Kill()
		_, _ = cmd.Process.Wait()
	}()
	if processAlive(cmd.Process.Pid) {
		t.Fatalf("pid %d runs sleep, must not count as this reader", cmd.Process.Pid)
	}
	if !processAlive(os.Getpid()) {
		t.Fatal("current process must count as alive")
	}
}
