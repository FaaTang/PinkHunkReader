/**
 * Log / text overlay highlight (ported from FlashShell shellLogHighlight).
 * Collects match ranges for timestamps, levels, SQL, logger names, and custom keywords.
 * Monaco applies these as decorations; settings preview uses hex segments.
 */

export const LOG_HIGHLIGHT_KEYS = [
  'timestamp',
  'threadId',
  'info',
  'debug',
  'warn',
  'error',
  'logger',
  'sql',
  'label',
] as const

export type LogHighlightKey = (typeof LOG_HIGHLIGHT_KEYS)[number]

export type LogHighlightColors = Record<LogHighlightKey, string>
export type LogHighlightRules = Record<LogHighlightKey, boolean>

export interface LogHighlightCustomKeyword {
  keyword: string
  color: string
  enabled: boolean
}

export interface LogHighlightConfig {
  colors: LogHighlightColors
  rules: LogHighlightRules
  keywords: LogHighlightCustomKeyword[]
}

export const DEFAULT_LOG_HIGHLIGHT_COLORS: LogHighlightColors = {
  timestamp: '#92d050',
  threadId: '#c586c0',
  info: '#569cd6',
  debug: '#ce9178',
  warn: '#dcdcaa',
  error: '#f44747',
  logger: '#4ec9b0',
  sql: '#dcdcaa',
  label: '#9cdcfe',
}

export const DEFAULT_CUSTOM_KEYWORD_COLOR = '#e5c07b'
export const MAX_CUSTOM_KEYWORDS = 64

export const LOG_HIGHLIGHT_SAMPLE =
  '2024-07-16 14:40:35.719 9992000288484 INFO o.g.f.c.d.r.Framework - Preparing: SELECT id FROM t'

export const LOG_COLOR_PRESETS: { id: string; labelKey: string; colors: LogHighlightColors }[] = [
  { id: 'windterm', labelKey: 'settings.highlight.preset.windterm', colors: { ...DEFAULT_LOG_HIGHLIGHT_COLORS } },
  {
    id: 'vscode',
    labelKey: 'settings.highlight.preset.vscode',
    colors: {
      timestamp: '#6a9955',
      threadId: '#c586c0',
      info: '#569cd6',
      debug: '#b5cea8',
      warn: '#dcdcaa',
      error: '#f44747',
      logger: '#4ec9b0',
      sql: '#ce9178',
      label: '#9cdcfe',
    },
  },
  {
    id: 'dracula',
    labelKey: 'settings.highlight.preset.dracula',
    colors: {
      timestamp: '#50fa7b',
      threadId: '#ff79c6',
      info: '#8be9fd',
      debug: '#bd93f9',
      warn: '#f1fa8c',
      error: '#ff5555',
      logger: '#ffb86c',
      sql: '#f1fa8c',
      label: '#8be9fd',
    },
  },
  {
    id: 'nord',
    labelKey: 'settings.highlight.preset.nord',
    colors: {
      timestamp: '#a3be8c',
      threadId: '#b48ead',
      info: '#81a1c1',
      debug: '#88c0d0',
      warn: '#ebcb8b',
      error: '#bf616a',
      logger: '#8fbcbb',
      sql: '#d08770',
      label: '#88c0d0',
    },
  },
  {
    id: 'solarized',
    labelKey: 'settings.highlight.preset.solarized',
    colors: {
      timestamp: '#859900',
      threadId: '#d33682',
      info: '#268bd2',
      debug: '#2aa198',
      warn: '#b58900',
      error: '#dc322f',
      logger: '#6c71c4',
      sql: '#cb4b16',
      label: '#839496',
    },
  },
  {
    id: 'monokai',
    labelKey: 'settings.highlight.preset.monokai',
    colors: {
      timestamp: '#a6e22e',
      threadId: '#f92672',
      info: '#66d9ef',
      debug: '#ae81ff',
      warn: '#e6db74',
      error: '#f92672',
      logger: '#fd971f',
      sql: '#e6db74',
      label: '#a1efe4',
    },
  },
  {
    id: 'one-dark',
    labelKey: 'settings.highlight.preset.oneDark',
    colors: {
      timestamp: '#98c379',
      threadId: '#c678dd',
      info: '#61afef',
      debug: '#56b6c2',
      warn: '#e5c07b',
      error: '#e06c75',
      logger: '#d19a66',
      sql: '#e5c07b',
      label: '#abb2bf',
    },
  },
  {
    id: 'tokyo-night',
    labelKey: 'settings.highlight.preset.tokyoNight',
    colors: {
      timestamp: '#9ece6a',
      threadId: '#bb9af7',
      info: '#7aa2f7',
      debug: '#7dcfff',
      warn: '#e0af68',
      error: '#f7768e',
      logger: '#ff9e64',
      sql: '#c0caf5',
      label: '#73daca',
    },
  },
  {
    id: 'github',
    labelKey: 'settings.highlight.preset.github',
    colors: {
      timestamp: '#3fb950',
      threadId: '#d2a8ff',
      info: '#58a6ff',
      debug: '#79c0ff',
      warn: '#d29922',
      error: '#ff7b72',
      logger: '#ffa657',
      sql: '#a5d6ff',
      label: '#8b949e',
    },
  },
  {
    id: 'soft',
    labelKey: 'settings.highlight.preset.soft',
    colors: {
      timestamp: '#8fbc8f',
      threadId: '#c9a0dc',
      info: '#7eb6d6',
      debug: '#a8c5b0',
      warn: '#d4c07a',
      error: '#e08a8a',
      logger: '#7dbdb5',
      sql: '#d4b896',
      label: '#9bb8d0',
    },
  },
  {
    id: 'vivid',
    labelKey: 'settings.highlight.preset.vivid',
    colors: {
      timestamp: '#00ff88',
      threadId: '#ff66cc',
      info: '#33bbff',
      debug: '#aa88ff',
      warn: '#ffee00',
      error: '#ff3333',
      logger: '#ffaa33',
      sql: '#ffff66',
      label: '#66ffff',
    },
  },
]

const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/

const RE_TIMESTAMP =
  /\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(?:[.,]\d{1,9})?|\b\d{2}:\d{2}:\d{2}(?:[.,]\d{1,3})?\b/g

const RE_LEVEL =
  /\b(TRACE|DEBUG|INFO|NOTICE|WARN(?:ING)?|ERROR|FATAL|SEVERE|CRITICAL)\b/gi

const RE_THREAD_AFTER_TS = /(\d{2}:\d{2}:\d{2}(?:[.,]\d{1,9})?\s+)(\d{4,})\b/g

const RE_LOGGER =
  /\b(?:[a-z](?:\.[A-Za-z0-9_$]+){2,}|\b(?:[a-zA-Z_]\w*\.){2,}[A-Za-z_]\w*)\b/g

const RE_SQL_LABEL =
  /\b(?:Preparing|Parameters|Total|Columns)\b:|(?:==>| <==)/g

const RE_SQL_KW =
  /\b(?:SELECT|INSERT|UPDATE|DELETE|FROM|WHERE|JOIN|LEFT|RIGHT|INNER|OUTER|INTO|VALUES|SET|AND|OR|NOT|NULL|AS|ON|ORDER|GROUP|HAVING|LIMIT|OFFSET|CREATE|ALTER|DROP|TABLE|INDEX|UNION|DISTINCT|COUNT|SUM|AVG|MAX|MIN|BETWEEN|LIKE|IN|EXISTS|CASE|WHEN|THEN|ELSE|END)\b/gi

const RE_BRACKET_LEVEL = /\[(TRACE|DEBUG|INFO|WARN(?:ING)?|ERROR|FATAL)\]/gi

export function mergeLogHighlightColors(input?: Partial<LogHighlightColors> | null): LogHighlightColors {
  const out: LogHighlightColors = { ...DEFAULT_LOG_HIGHLIGHT_COLORS }
  if (!input || typeof input !== 'object') return out
  for (const key of LOG_HIGHLIGHT_KEYS) {
    const val = input[key]
    if (typeof val === 'string' && HEX_COLOR.test(val.trim())) {
      out[key] = val.trim()
    }
  }
  return out
}

export function mergeLogHighlightRules(disabled?: string[] | null): LogHighlightRules {
  const set = new Set(Array.isArray(disabled) ? disabled : [])
  const rules = {} as LogHighlightRules
  for (const key of LOG_HIGHLIGHT_KEYS) {
    rules[key] = !set.has(key)
  }
  return rules
}

export function rulesToDisabled(rules?: Partial<LogHighlightRules> | null): string[] {
  if (!rules || typeof rules !== 'object') return []
  return LOG_HIGHLIGHT_KEYS.filter((k) => rules[k] === false)
}

export function normalizeCustomKeywords(list?: unknown): LogHighlightCustomKeyword[] {
  if (!Array.isArray(list)) return []
  const out: LogHighlightCustomKeyword[] = []
  const seen = new Set<string>()
  for (const item of list) {
    const raw = item as { keyword?: string; color?: string; enabled?: boolean } | null
    const keyword = String(raw?.keyword || '').trim()
    if (!keyword) continue
    const key = keyword.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    let color = String(raw?.color || '').trim()
    if (!HEX_COLOR.test(color)) color = DEFAULT_CUSTOM_KEYWORD_COLOR
    const enabled = raw?.enabled !== false
    out.push({ keyword, color, enabled })
    if (out.length >= MAX_CUSTOM_KEYWORDS) break
  }
  return out
}

export function mergeLogHighlightConfig(input?: {
  colors?: Partial<LogHighlightColors> | null
  disabled?: string[] | null
  rules?: Partial<LogHighlightRules> | null
  keywords?: unknown
} | null): LogHighlightConfig {
  const rules = mergeLogHighlightRules(input?.disabled)
  if (input?.rules) {
    for (const key of LOG_HIGHLIGHT_KEYS) {
      if (Object.prototype.hasOwnProperty.call(input.rules, key)) {
        rules[key] = input.rules[key] !== false
      }
    }
  }
  return {
    colors: mergeLogHighlightColors(input?.colors),
    rules,
    keywords: normalizeCustomKeywords(input?.keywords),
  }
}

export function getLogHighlightPreset(id: string) {
  return LOG_COLOR_PRESETS.find((p) => p.id === id) || LOG_COLOR_PRESETS[0]
}

export function matchLogHighlightPreset(colors?: Partial<LogHighlightColors> | null): string {
  const merged = mergeLogHighlightColors(colors)
  for (const preset of LOG_COLOR_PRESETS) {
    const same = LOG_HIGHLIGHT_KEYS.every(
      (key) => String(merged[key]).toLowerCase() === String(preset.colors[key]).toLowerCase(),
    )
    if (same) return preset.id
  }
  return 'custom'
}

export function collectLogHighlightPredefineColors(): string[] {
  const set = new Set(Object.values(DEFAULT_LOG_HIGHLIGHT_COLORS))
  for (const preset of LOG_COLOR_PRESETS) {
    Object.values(preset.colors).forEach((c) => set.add(c))
  }
  set.add(DEFAULT_CUSTOM_KEYWORD_COLOR)
  return [...set]
}

function escapeRegExp(s: string) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function isRuleOn(rules: LogHighlightRules, key: LogHighlightKey) {
  return rules[key] !== false
}

function levelRuleKey(level: string): LogHighlightKey {
  const lv = String(level).toUpperCase()
  if (lv === 'DEBUG' || lv === 'TRACE') return 'debug'
  if (lv === 'WARN' || lv === 'WARNING') return 'warn'
  if (lv === 'ERROR' || lv === 'FATAL' || lv === 'SEVERE' || lv === 'CRITICAL') return 'error'
  return 'info'
}

export interface LogHighlightMatch {
  start: number
  end: number
  color: string
  priority: number
}

function pushMatch(matches: LogHighlightMatch[], start: number, end: number, color: string, priority = 1) {
  if (!color || start < 0 || end <= start) return
  matches.push({ start, end, color, priority })
}

export function collectLogMatches(line: string, config: LogHighlightConfig): LogHighlightMatch[] {
  const { colors, rules, keywords } = config
  const matches: LogHighlightMatch[] = []

  const run = (re: RegExp, color: string, ruleKey: LogHighlightKey) => {
    if (!isRuleOn(rules, ruleKey)) return
    re.lastIndex = 0
    let m: RegExpExecArray | null
    while ((m = re.exec(line)) !== null) {
      pushMatch(matches, m.index, m.index + m[0].length, color)
      if (m[0].length === 0) re.lastIndex++
    }
  }

  const runGroup = (re: RegExp, groupIdx: number, color: string, ruleKey: LogHighlightKey) => {
    if (!isRuleOn(rules, ruleKey)) return
    re.lastIndex = 0
    let m: RegExpExecArray | null
    while ((m = re.exec(line)) !== null) {
      const g = m[groupIdx]
      if (!g) continue
      const start = m.index + m[0].indexOf(g)
      pushMatch(matches, start, start + g.length, color)
      if (m[0].length === 0) re.lastIndex++
    }
  }

  const runLevel = (re: RegExp) => {
    re.lastIndex = 0
    let m: RegExpExecArray | null
    while ((m = re.exec(line)) !== null) {
      const rk = levelRuleKey(m[1])
      if (!isRuleOn(rules, rk)) continue
      pushMatch(matches, m.index, m.index + m[0].length, colors[rk])
      if (m[0].length === 0) re.lastIndex++
    }
  }

  run(RE_TIMESTAMP, colors.timestamp, 'timestamp')
  runGroup(RE_THREAD_AFTER_TS, 2, colors.threadId, 'threadId')
  runLevel(RE_BRACKET_LEVEL)
  runLevel(RE_LEVEL)
  run(RE_LOGGER, colors.logger, 'logger')
  run(RE_SQL_LABEL, colors.label, 'label')
  if (/\b(?:Preparing|Parameters|SELECT|INSERT|UPDATE|DELETE)\b/i.test(line)) {
    run(RE_SQL_KW, colors.sql, 'sql')
  }

  for (const item of keywords) {
    if (!item.enabled || !item.keyword) continue
    const re = new RegExp(escapeRegExp(item.keyword), 'gi')
    let m: RegExpExecArray | null
    while ((m = re.exec(line)) !== null) {
      pushMatch(matches, m.index, m.index + m[0].length, item.color)
      if (m[0].length === 0) re.lastIndex++
    }
  }

  return matches
}

/** Higher priority (lower number) wins; overlapping lower-priority ranges are clipped. */
export function pickLogMatches(matches: LogHighlightMatch[]): LogHighlightMatch[] {
  const sorted = [...matches].sort(
    (a, b) => a.priority - b.priority || a.start - b.start || b.end - a.end,
  )
  const placed: LogHighlightMatch[] = []
  for (const m of sorted) {
    let fragments = [{ start: m.start, end: m.end, color: m.color, priority: m.priority }]
    for (const p of placed) {
      const next: typeof fragments = []
      for (const f of fragments) {
        if (f.end <= p.start || f.start >= p.end) {
          next.push(f)
          continue
        }
        if (f.start < p.start) next.push({ ...f, end: p.start })
        if (f.end > p.end) next.push({ ...f, start: p.end })
      }
      fragments = next
      if (!fragments.length) break
    }
    for (const f of fragments) {
      if (f.end > f.start) placed.push(f)
    }
  }
  placed.sort((a, b) => a.start - b.start)
  return placed
}

export function logHighlightPreviewSegments(
  sample: string,
  config: LogHighlightConfig,
): { text: string; color: string | null }[] {
  const plain = String(sample || '')
  if (!plain) return [{ text: '', color: null }]
  const picked = pickLogMatches(collectLogMatches(plain, config))
  if (!picked.length) return [{ text: plain, color: null }]
  const segs: { text: string; color: string | null }[] = []
  let pos = 0
  for (const m of picked) {
    if (m.start > pos) segs.push({ text: plain.slice(pos, m.start), color: null })
    segs.push({ text: plain.slice(m.start, m.end), color: m.color })
    pos = m.end
  }
  if (pos < plain.length) segs.push({ text: plain.slice(pos), color: null })
  return segs
}

/** Stable CSS class suffix from a hex color. */
export function colorClassSuffix(hex: string): string {
  return String(hex || '').replace('#', '').toLowerCase()
}
