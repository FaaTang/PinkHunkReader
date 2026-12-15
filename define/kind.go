package define

import (
	"path/filepath"
	"strings"
)

var markdownExt = map[string]struct{}{
	".md": {}, ".markdown": {}, ".mdown": {}, ".mdx": {},
}

var imageExt = map[string]struct{}{
	".png": {}, ".jpg": {}, ".jpeg": {}, ".gif": {}, ".webp": {}, ".svg": {}, ".bmp": {}, ".ico": {},
}

// textExt: plain / config / source — opened in Monaco and editable.
// Prefer Notepad++-style coverage: PEM/SSH keys, certs, patches, infra as text.
var textExt = map[string]struct{}{
	// Plain text & logs
	".txt": {}, ".text": {}, ".log": {}, ".out": {}, ".err": {},
	".nfo": {}, ".diz": {}, ".me": {}, ".readme": {},
	// Data / config
	".json": {}, ".jsonc": {}, ".jsonl": {}, ".yaml": {}, ".yml": {},
	".toml": {}, ".ini": {}, ".cfg": {}, ".conf": {}, ".config": {},
	".csv": {}, ".tsv": {}, ".env": {}, ".properties": {},
	".plist": {}, ".editorconfig": {}, ".reg": {}, ".inf": {},
	".hcl": {}, ".tf": {}, ".tfvars": {}, ".nix": {}, ".cmake": {},
	// Crypto / SSH / certs (PEM and related text forms)
	".pem": {}, ".key": {}, ".pub": {}, ".crt": {}, ".cer": {},
	".csr": {}, ".crl": {}, ".asc": {}, ".gpg": {}, ".pgp": {},
	// Markup / style / docs
	".xml": {}, ".html": {}, ".htm": {}, ".css": {}, ".scss": {}, ".less": {},
	".xsl": {}, ".xsd": {}, ".dtd": {}, ".svgz": {},
	".rst": {}, ".adoc": {}, ".asciidoc": {}, ".tex": {}, ".bib": {},
	".mermaid": {}, ".mmd": {},
	// Scripts / code
	".js": {}, ".jsx": {}, ".ts": {}, ".tsx": {}, ".mjs": {}, ".cjs": {},
	".go": {}, ".rs": {}, ".py": {}, ".java": {}, ".kt": {}, ".kts": {},
	".c": {}, ".h": {}, ".cpp": {}, ".cc": {}, ".cxx": {}, ".hpp": {}, ".hxx": {},
	".cs": {}, ".php": {}, ".rb": {}, ".lua": {}, ".r": {}, ".swift": {}, ".dart": {}, ".zig": {},
	".scala": {}, ".sc": {}, ".groovy": {}, ".gradle": {}, ".clj": {}, ".cljs": {},
	".hs": {}, ".lhs": {}, ".erl": {}, ".hrl": {}, ".ex": {}, ".exs": {},
	".fs": {}, ".fsx": {}, ".fsi": {}, ".ml": {}, ".mli": {},
	".vb": {}, ".vbs": {}, ".ahk": {}, ".coffee": {}, ".litcoffee": {},
	".sh": {}, ".bash": {}, ".zsh": {}, ".fish": {}, ".bat": {}, ".cmd": {}, ".ps1": {},
	".sql": {}, ".graphql": {}, ".graphqls": {}, ".gql": {}, ".proto": {},
	".vue": {}, ".svelte": {}, ".astro": {},
	".s": {}, ".asm": {},
	".wat": {}, ".wast": {},
	".ipynb": {},
	// Diff / patch
	".diff": {}, ".patch": {},
	// Project / VCS misc
	".gitignore": {}, ".gitattributes": {}, ".gitmodules": {}, ".dockerignore": {},
	".npmrc": {}, ".nvmrc": {}, ".yarnrc": {},
	".makefile": {}, ".mk": {},
	".http": {}, ".rest": {},
	".htaccess": {}, ".htpasswd": {},
	".lock": {}, // package-lock / yarn.lock / Cargo.lock (text)
}

// wordExt: Word — .docx preview via mammoth; .doc opens the viewer with an unsupported hint.
var wordExt = map[string]struct{}{
	".docx": {}, ".doc": {},
}

// excelExt: Excel — read-only preview.
var excelExt = map[string]struct{}{
	".xlsx": {}, ".xls": {},
}

// DetectKind returns the viewer kind for a file path.
func DetectKind(path string) string {
	base := strings.ToLower(filepath.Base(path))
	ext := strings.ToLower(filepath.Ext(path))

	switch base {
	case "makefile", "dockerfile", "license", "licence", "readme", "changelog", "authors", "copying",
		"gemfile", "rakefile", "procfile", "vagrantfile", "cmakelists.txt",
		"id_rsa", "id_dsa", "id_ecdsa", "id_ed25519", "id_ed25519_sk", "id_ecdsa_sk",
		"known_hosts", "authorized_keys", "config",
		"hosts", "hostname", "resolv.conf", "fstab", "passwd", "group", "shadow",
		".bashrc", ".bash_profile", ".bash_history", ".zshrc", ".zprofile", ".profile",
		".gitconfig", ".gitignore", ".gitmodules", ".npmrc", ".nvmrc",
		".editorconfig", ".dockerignore", ".htaccess", ".htpasswd":
		return KindText
	}

	if _, ok := markdownExt[ext]; ok {
		return KindMarkdown
	}
	if ext == ".pdf" {
		return KindPDF
	}
	if _, ok := imageExt[ext]; ok {
		return KindImage
	}
	if _, ok := wordExt[ext]; ok {
		return KindWord
	}
	if _, ok := excelExt[ext]; ok {
		return KindExcel
	}
	if _, ok := textExt[ext]; ok {
		return KindText
	}
	if ext == "" {
		return KindText
	}
	return KindUnknown
}

// IsEditable reports whether the kind supports in-app editing.
func IsEditable(kind string) bool {
	return kind == KindMarkdown || kind == KindText
}
