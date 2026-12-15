import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  DEFAULT_SHORTCUTS,
  type ShortcutId,
  type ShortcutMap,
  loadShortcuts,
  saveShortcuts,
} from './shortcuts'
import {
  DEFAULT_RECENT_MAX,
  type RecentFile,
  clearRecentFiles,
  loadRecentFiles,
  loadRecentMax,
  pushRecentFile,
  saveRecentMax,
  trimRecentFiles,
} from './recentFiles'
import {
  type AutoSavePreferences,
  loadAutoSavePreferences,
  saveAutoSavePreferences,
} from './autoSavePreferences'
import {
  type ViewerPreferences,
  loadViewerPreferences,
  saveViewerPreferences,
} from './viewerPreferences'
import {
  type LogHighlightPreferences,
  loadLogHighlightPreferences,
  saveLogHighlightPreferences,
} from './logHighlightPreferences'
import {
  applyThemeToDocument,
  DEFAULT_ACCENT_HEX,
  loadThemePreferences,
  readSystemPrefersDark,
  resolveDarkMode,
  saveThemePreferences,
  sanitizeAccentHex,
  sanitizeThemeMode,
  type ThemeMode,
  type ThemePreferences,
} from './themePreferences'

export type GoToKind = 'page' | 'line'

export interface GoToTarget {
  kind: GoToKind
  current: number
  max: number
  go: (n: number) => void | Promise<void>
}

export type SettingsSection = 'shortcuts' | 'general' | 'appearance' | 'highlight' | 'proxy' | 'about'

interface AppSettingsValue {
  shortcuts: ShortcutMap
  setShortcut: (id: ShortcutId, binding: ShortcutMap[ShortcutId]) => void
  resetShortcuts: () => void
  recentFiles: RecentFile[]
  recentMax: number
  setRecentMax: (n: number) => void
  rememberRecent: (path: string, isDir?: boolean) => void
  clearRecent: () => void
  autoSave: AutoSavePreferences
  setAutoSaveEnabled: (enabled: boolean) => void
  setAutoSaveIntervalSeconds: (seconds: number) => void
  viewers: ViewerPreferences
  setPdfDarkInvert: (enabled: boolean) => void
  logHighlight: LogHighlightPreferences
  setLogHighlight: (prefs: LogHighlightPreferences) => void
  theme: ThemePreferences
  darkMode: boolean
  setThemeMode: (mode: ThemeMode) => void
  setThemeAccent: (accent: string) => void
  resetThemeAccent: () => void
  goToTarget: GoToTarget | null
  registerGoTo: (target: GoToTarget | null) => void
  goToOpen: boolean
  openGoTo: () => void
  closeGoTo: () => void
  settingsOpen: boolean
  settingsSection: SettingsSection
  openSettings: (section?: SettingsSection) => void
  closeSettings: () => void
  setSettingsSection: (section: SettingsSection) => void
}

const AppSettingsContext = createContext<AppSettingsValue | null>(null)

export function AppSettingsProvider({ children }: { children: ReactNode }) {
  const [shortcuts, setShortcuts] = useState<ShortcutMap>(() => loadShortcuts())
  const [recentMax, setRecentMaxState] = useState(() => loadRecentMax())
  const [recentFiles, setRecentFiles] = useState<RecentFile[]>(() => loadRecentFiles(loadRecentMax()))
  const [autoSave, setAutoSaveState] = useState<AutoSavePreferences>(() => loadAutoSavePreferences())
  const [viewers, setViewersState] = useState<ViewerPreferences>(() => loadViewerPreferences())
  const [logHighlight, setLogHighlightState] = useState<LogHighlightPreferences>(() => loadLogHighlightPreferences())
  const [theme, setThemeState] = useState<ThemePreferences>(() => loadThemePreferences())
  const [systemDark, setSystemDark] = useState(() => readSystemPrefersDark())
  const [goToOpen, setGoToOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settingsSection, setSettingsSection] = useState<SettingsSection>('general')
  const goToTargetRef = useRef<GoToTarget | null>(null)
  const [goToTarget, setGoToTarget] = useState<GoToTarget | null>(null)
  const darkMode = resolveDarkMode(theme.mode, systemDark)

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => setSystemDark(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    applyThemeToDocument(darkMode, theme.accent)
  }, [darkMode, theme.accent])

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setThemeState((prev) => saveThemePreferences({ ...prev, mode: sanitizeThemeMode(mode) }))
  }, [])

  const setThemeAccent = useCallback((accent: string) => {
    setThemeState((prev) => saveThemePreferences({ ...prev, accent: sanitizeAccentHex(accent) }))
  }, [])

  const resetThemeAccent = useCallback(() => {
    setThemeState((prev) => saveThemePreferences({ ...prev, accent: DEFAULT_ACCENT_HEX }))
  }, [])

  const setShortcut = useCallback((id: ShortcutId, binding: ShortcutMap[ShortcutId]) => {
    setShortcuts((prev) => {
      const next = { ...prev, [id]: binding }
      saveShortcuts(next)
      return next
    })
  }, [])

  const resetShortcuts = useCallback(() => {
    const next = { ...DEFAULT_SHORTCUTS }
    saveShortcuts(next)
    setShortcuts(next)
  }, [])

  const setRecentMax = useCallback((n: number) => {
    const clamped = saveRecentMax(n)
    setRecentMaxState(clamped)
    setRecentFiles(trimRecentFiles(clamped))
  }, [])

  const rememberRecent = useCallback((path: string, isDir = false) => {
    setRecentFiles(pushRecentFile(path, recentMax, isDir))
  }, [recentMax])

  const clearRecent = useCallback(() => {
    setRecentFiles(clearRecentFiles())
  }, [])

  const setAutoSaveEnabled = useCallback((enabled: boolean) => {
    setAutoSaveState((prev) => saveAutoSavePreferences({ ...prev, enabled }))
  }, [])

  const setAutoSaveIntervalSeconds = useCallback((seconds: number) => {
    setAutoSaveState((prev) => saveAutoSavePreferences({ ...prev, intervalSeconds: seconds }))
  }, [])

  const setPdfDarkInvert = useCallback((enabled: boolean) => {
    setViewersState((prev) => saveViewerPreferences({ ...prev, pdfDarkInvert: enabled }))
  }, [])

  const setLogHighlight = useCallback((prefs: LogHighlightPreferences) => {
    setLogHighlightState(saveLogHighlightPreferences(prefs))
  }, [])

  const registerGoTo = useCallback((target: GoToTarget | null) => {
    goToTargetRef.current = target
    setGoToTarget(target)
  }, [])

  const value = useMemo<AppSettingsValue>(() => ({
    shortcuts,
    setShortcut,
    resetShortcuts,
    recentFiles,
    recentMax,
    setRecentMax,
    rememberRecent,
    clearRecent,
    autoSave,
    setAutoSaveEnabled,
    setAutoSaveIntervalSeconds,
    viewers,
    setPdfDarkInvert,
    logHighlight,
    setLogHighlight,
    theme,
    darkMode,
    setThemeMode,
    setThemeAccent,
    resetThemeAccent,
    goToTarget,
    registerGoTo,
    goToOpen,
    openGoTo: () => {
      if (goToTargetRef.current) setGoToOpen(true)
    },
    closeGoTo: () => setGoToOpen(false),
    settingsOpen,
    settingsSection,
    openSettings: (section = 'general') => {
      setSettingsSection(section)
      setSettingsOpen(true)
    },
    closeSettings: () => setSettingsOpen(false),
    setSettingsSection,
  }), [
    shortcuts,
    setShortcut,
    resetShortcuts,
    recentFiles,
    recentMax,
    setRecentMax,
    rememberRecent,
    clearRecent,
    autoSave,
    setAutoSaveEnabled,
    setAutoSaveIntervalSeconds,
    viewers,
    setPdfDarkInvert,
    logHighlight,
    setLogHighlight,
    theme,
    darkMode,
    setThemeMode,
    setThemeAccent,
    resetThemeAccent,
    goToTarget,
    registerGoTo,
    goToOpen,
    settingsOpen,
    settingsSection,
  ])

  return (
    <AppSettingsContext.Provider value={value}>
      {children}
    </AppSettingsContext.Provider>
  )
}

export function useAppSettings() {
  const ctx = useContext(AppSettingsContext)
  if (!ctx) throw new Error('useAppSettings requires AppSettingsProvider')
  return ctx
}

/** Register a go-to target while the viewer is mounted. */
export function useRegisterGoTo(target: GoToTarget | null) {
  const { registerGoTo } = useAppSettings()
  const goRef = useRef(target?.go)
  goRef.current = target?.go

  const kind = target?.kind
  const current = target?.current
  const max = target?.max
  const enabled = Boolean(target)

  useEffect(() => {
    if (!enabled || !kind || current == null || max == null) {
      registerGoTo(null)
      return () => registerGoTo(null)
    }
    registerGoTo({
      kind,
      current,
      max,
      go: (n) => {
        void goRef.current?.(n)
      },
    })
    return () => registerGoTo(null)
  }, [registerGoTo, enabled, kind, current, max])
}

export { DEFAULT_RECENT_MAX }
