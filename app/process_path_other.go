//go:build !windows && !darwin && !linux

package app

func processExecutablePath(_ int) (string, error) {
	return "", errProcessExecutablePathUnsupported
}
