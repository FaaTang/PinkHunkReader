import { useEffect, useRef } from 'react'
import { useAppSettings } from '../settings/AppSettingsContext'
import { logHighlightConfigFromPrefs } from '../settings/logHighlightPreferences'
import {
  colorClassSuffix,
  collectLogMatches,
  pickLogMatches,
  type LogHighlightConfig,
} from '../utils/logHighlight'

const STYLE_ID = 'ph-log-hl-dynamic-styles'
const CLASS_PREFIX = 'ph-log-hl-'

function ensureHighlightStyles(config: LogHighlightConfig) {
  let el = document.getElementById(STYLE_ID) as HTMLStyleElement | null
  if (!el) {
    el = document.createElement('style')
    el.id = STYLE_ID
    document.head.appendChild(el)
  }
  const colors = new Set<string>()
  for (const c of Object.values(config.colors)) colors.add(c)
  for (const kw of config.keywords) {
    if (kw.enabled) colors.add(kw.color)
  }
  const rules: string[] = []
  for (const hex of colors) {
    const suffix = colorClassSuffix(hex)
    if (!suffix) continue
    rules.push(`.monaco-editor .${CLASS_PREFIX}${suffix} { color: ${hex} !important; }`)
  }
  el.textContent = rules.join('\n')
}

type MonacoEditorLike = {
  getModel?: () => {
    getLineCount: () => number
    getLineContent: (line: number) => string
  } | null
  getVisibleRanges?: () => { startLineNumber: number; endLineNumber: number }[]
  createDecorationsCollection?: (decorations?: unknown[]) => {
    set: (decorations: unknown[]) => void
    clear: () => void
  }
  deltaDecorations?: (old: string[], next: unknown[]) => string[]
  onDidScrollChange?: (listener: () => void) => { dispose: () => void }
  onDidChangeModelContent?: (listener: () => void) => { dispose: () => void }
  onDidChangeModel?: (listener: () => void) => { dispose: () => void }
}

/**
 * Overlay log-style highlights (timestamp / level / SQL / custom keywords)
 * onto the visible Monaco viewport.
 */
export function useLogHighlightDecorations(
  editor: MonacoEditorLike | null | undefined,
  active = true,
) {
  const { logHighlight } = useAppSettings()
  const collectionRef = useRef<{ set: (d: unknown[]) => void; clear: () => void } | null>(null)
  const legacyIdsRef = useRef<string[]>([])
  const rafRef = useRef(0)

  useEffect(() => {
    if (!editor || !active) return

    const config = logHighlightConfigFromPrefs(logHighlight)
    if (!logHighlight.enabled) {
      collectionRef.current?.clear?.()
      if (editor.deltaDecorations && legacyIdsRef.current.length) {
        legacyIdsRef.current = editor.deltaDecorations(legacyIdsRef.current, [])
      }
      return
    }

    ensureHighlightStyles(config)

    const apply = () => {
      const model = editor.getModel?.()
      if (!model) return

      const visible = editor.getVisibleRanges?.() ?? []
      const ranges = visible.length
        ? visible
        : [{ startLineNumber: 1, endLineNumber: Math.min(model.getLineCount(), 200) }]

      // Pad a few lines so scrolling does not flash uncolored edges.
      const pad = 8
      const lineCount = model.getLineCount()
      const decorations: {
        range: { startLineNumber: number; startColumn: number; endLineNumber: number; endColumn: number }
        options: { inlineClassName: string; description: string }
      }[] = []

      for (const vr of ranges) {
        const from = Math.max(1, vr.startLineNumber - pad)
        const to = Math.min(lineCount, vr.endLineNumber + pad)
        for (let line = from; line <= to; line++) {
          const text = model.getLineContent(line)
          if (!text) continue
          const picked = pickLogMatches(collectLogMatches(text, config))
          for (const m of picked) {
            const suffix = colorClassSuffix(m.color)
            if (!suffix) continue
            decorations.push({
              range: {
                startLineNumber: line,
                startColumn: m.start + 1,
                endLineNumber: line,
                endColumn: m.end + 1,
              },
              options: {
                inlineClassName: `${CLASS_PREFIX}${suffix}`,
                description: 'ph-log-highlight',
              },
            })
          }
        }
      }

      if (editor.createDecorationsCollection) {
        if (!collectionRef.current) {
          collectionRef.current = editor.createDecorationsCollection(decorations)
        } else {
          collectionRef.current.set(decorations)
        }
      } else if (editor.deltaDecorations) {
        legacyIdsRef.current = editor.deltaDecorations(legacyIdsRef.current, decorations)
      }
    }

    const schedule = () => {
      if (rafRef.current) return
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = 0
        apply()
      })
    }

    apply()
    const d1 = editor.onDidScrollChange?.(schedule)
    const d2 = editor.onDidChangeModelContent?.(schedule)
    const d3 = editor.onDidChangeModel?.(schedule)

    return () => {
      d1?.dispose?.()
      d2?.dispose?.()
      d3?.dispose?.()
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current)
        rafRef.current = 0
      }
      collectionRef.current?.clear?.()
      collectionRef.current = null
      if (editor.deltaDecorations && legacyIdsRef.current.length) {
        legacyIdsRef.current = editor.deltaDecorations(legacyIdsRef.current, [])
      }
    }
  }, [editor, active, logHighlight])
}
