import { isJsonFile } from './jsonFormat'

export function langFromPath(path: string, name = ''): string {
  const lower = path.toLowerCase()
  const base = (name || lower.split(/[/\\]/).pop() || '').toLowerCase()
  if (isJsonFile(path, name) || lower.endsWith('.ipynb')) return 'json'
  if (lower.endsWith('.ts') || lower.endsWith('.tsx')) return 'typescript'
  if (lower.endsWith('.js') || lower.endsWith('.jsx') || lower.endsWith('.mjs') || lower.endsWith('.cjs') || lower.endsWith('.coffee') || lower.endsWith('.litcoffee')) {
    return 'javascript'
  }
  if (lower.endsWith('.go')) return 'go'
  if (lower.endsWith('.py')) return 'python'
  if (lower.endsWith('.yaml') || lower.endsWith('.yml')) return 'yaml'
  if (lower.endsWith('.toml') || lower.endsWith('.ini') || lower.endsWith('.cfg') || lower.endsWith('.conf') || lower.endsWith('.config') || lower.endsWith('.properties') || lower.endsWith('.editorconfig') || lower.endsWith('.env') || lower.endsWith('.tf') || lower.endsWith('.tfvars') || lower.endsWith('.hcl') || lower.endsWith('.nix') || lower.endsWith('.inf') || lower.endsWith('.reg')) {
    return 'ini'
  }
  if (lower.endsWith('.css') || lower.endsWith('.scss') || lower.endsWith('.less')) return 'css'
  if (lower.endsWith('.html') || lower.endsWith('.htm') || lower.endsWith('.vue') || lower.endsWith('.svelte') || lower.endsWith('.astro')) return 'html'
  if (lower.endsWith('.xml') || lower.endsWith('.plist') || lower.endsWith('.xsl') || lower.endsWith('.xsd') || lower.endsWith('.dtd')) return 'xml'
  if (lower.endsWith('.sql')) return 'sql'
  if (lower.endsWith('.sh') || lower.endsWith('.bash') || lower.endsWith('.zsh') || lower.endsWith('.fish') || base === 'dockerfile' || base === 'makefile' || lower.endsWith('.mk')) {
    return 'shell'
  }
  if (lower.endsWith('.bat') || lower.endsWith('.cmd') || lower.endsWith('.ps1')) return 'powershell'
  if (lower.endsWith('.java') || lower.endsWith('.kt') || lower.endsWith('.kts') || lower.endsWith('.scala') || lower.endsWith('.sc') || lower.endsWith('.groovy') || lower.endsWith('.gradle')) {
    return 'java'
  }
  if (lower.endsWith('.rs')) return 'rust'
  if (
    lower.endsWith('.c') ||
    lower.endsWith('.h') ||
    lower.endsWith('.cpp') ||
    lower.endsWith('.hpp') ||
    lower.endsWith('.cc') ||
    lower.endsWith('.cxx') ||
    lower.endsWith('.hxx') ||
    lower.endsWith('.s') ||
    lower.endsWith('.asm')
  ) {
    return 'cpp'
  }
  if (lower.endsWith('.cs')) return 'csharp'
  if (lower.endsWith('.php')) return 'php'
  if (lower.endsWith('.rb') || base === 'gemfile' || base === 'rakefile') return 'ruby'
  if (lower.endsWith('.lua')) return 'lua'
  if (lower.endsWith('.r')) return 'r'
  if (lower.endsWith('.swift')) return 'swift'
  if (lower.endsWith('.dart')) return 'dart'
  if (lower.endsWith('.md') || lower.endsWith('.markdown') || lower.endsWith('.mdx') || lower.endsWith('.rst') || lower.endsWith('.adoc') || lower.endsWith('.asciidoc')) {
    return 'markdown'
  }
  if (lower.endsWith('.graphql') || lower.endsWith('.gql') || lower.endsWith('.graphqls')) return 'graphql'
  if (lower.endsWith('.proto')) return 'protobuf'
  if (lower.endsWith('.diff') || lower.endsWith('.patch')) return 'plaintext'
  // PEM / keys / certs — plain text; overlay highlight still applies
  if (
    lower.endsWith('.pem') ||
    lower.endsWith('.key') ||
    lower.endsWith('.pub') ||
    lower.endsWith('.crt') ||
    lower.endsWith('.cer') ||
    lower.endsWith('.csr') ||
    lower.endsWith('.crl') ||
    lower.endsWith('.asc') ||
    lower.endsWith('.gpg') ||
    lower.endsWith('.pgp') ||
    base === 'id_rsa' ||
    base === 'id_dsa' ||
    base === 'id_ecdsa' ||
    base === 'id_ed25519' ||
    base === 'known_hosts' ||
    base === 'authorized_keys'
  ) {
    return 'plaintext'
  }
  return 'plaintext'
}
