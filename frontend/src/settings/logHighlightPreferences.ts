import {
  type LogHighlightColors,
  type LogHighlightCustomKeyword,
  type LogHighlightConfig,
  mergeLogHighlightColors,
  mergeLogHighlightConfig,
  normalizeCustomKeywords,
  rulesToDisabled,
} from '../utils/logHighlight'

const STORAGE_KEY = 'pinkhunk-reader.logHighlight.v1'

export interface LogHighlightPreferences {
  enabled: boolean
  colors: LogHighlightColors
  disabled: string[]
  keywords: LogHighlightCustomKeyword[]
}

export const DEFAULT_LOG_HIGHLIGHT_PREFERENCES: LogHighlightPreferences = {
  enabled: true,
  colors: mergeLogHighlightColors(null),
  disabled: [],
  keywords: [],
}

export function normalizeLogHighlightPreferences(
  raw: Partial<LogHighlightPreferences> | null | undefined,
): LogHighlightPreferences {
  return {
    enabled: raw?.enabled !== false,
    colors: mergeLogHighlightColors(raw?.colors),
    disabled: Array.isArray(raw?.disabled)
      ? raw!.disabled.filter((k): k is string => typeof k === 'string')
      : [],
    keywords: normalizeCustomKeywords(raw?.keywords),
  }
}

export function loadLogHighlightPreferences(): LogHighlightPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_LOG_HIGHLIGHT_PREFERENCES, colors: mergeLogHighlightColors(null) }
    return normalizeLogHighlightPreferences(JSON.parse(raw) as Partial<LogHighlightPreferences>)
  } catch {
    return { ...DEFAULT_LOG_HIGHLIGHT_PREFERENCES, colors: mergeLogHighlightColors(null) }
  }
}

export function saveLogHighlightPreferences(prefs: LogHighlightPreferences): LogHighlightPreferences {
  const next = normalizeLogHighlightPreferences(prefs)
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    /* ignore quota / private mode */
  }
  return next
}

export function logHighlightConfigFromPrefs(prefs: LogHighlightPreferences): LogHighlightConfig {
  return mergeLogHighlightConfig({
    colors: prefs.colors,
    disabled: prefs.disabled,
    keywords: prefs.keywords,
  })
}

export function prefsWithRules(
  prefs: LogHighlightPreferences,
  rules: Record<string, boolean>,
): LogHighlightPreferences {
  return {
    ...prefs,
    disabled: rulesToDisabled(rules),
  }
}
