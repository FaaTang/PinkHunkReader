import { useCallback, useEffect, useRef, useState } from 'react'
import Editor, { loader, type EditorProps, type OnMount } from '@monaco-editor/react'
import { ViewerLoading } from './ViewerLoading'
import { ensureMonaco, isMonacoReady, whenMonacoReady } from '../monaco'
import { useT } from '../i18n'
import { useAppSettings } from '../settings/AppSettingsContext'

/** True when another mounted Monaco editor still shows this model. */
function isModelShownElsewhere(model: { isDisposed(): boolean }): boolean {
  if (model.isDisposed()) return false
  try {
    const editors = (window as any).monaco?.editor?.getEditors?.() ?? []
    return editors.some((ed: any) => ed?.getModel?.() === model)
  } catch {
    return false
  }
}

/** Thin wrapper that waits for local monaco before mounting the editor. */
export function MonacoEditor(props: EditorProps) {
  const t = useT()
  const { darkMode } = useAppSettings()
  const [ready, setReady] = useState(isMonacoReady())
  const editorRef = useRef<any>(null)
  const resizeObserverRef = useRef<ResizeObserver | null>(null)

  const scrollBeyondRef = useRef<boolean | null>(null)
  const syncRafRef = useRef(0)

  /**
   * `scrollBeyondLastLine` always leaves one viewport of scroll space, so
   * Monaco shows a vertical scrollbar even for a three-line file. Enable it
   * only when the content actually overflows the viewport; a file that fits
   * stays scrollbar-free, while long files keep scrolling past the last line.
   *
   * Skip updateOptions when the boolean is unchanged — ResizeObserver + large
   * documents otherwise re-layout on tiny chrome-driven size noise (e.g. tab hover).
   */
  const syncScrollBeyond = useCallback(async () => {
    const ed = editorRef.current
    if (!ed) return
    try {
      const monaco = await loader.init()
      const model = ed.getModel?.()
      const layout = ed.getLayoutInfo?.()
      if (!model || !layout?.height) return
      const lineHeight = ed.getOption?.(monaco.editor.EditorOption.lineHeight) ?? 19
      const fits = model.getLineCount() * lineHeight <= layout.height
      const beyond = !fits
      if (scrollBeyondRef.current === beyond) return
      scrollBeyondRef.current = beyond
      ed.updateOptions({ scrollBeyondLastLine: beyond })
    } catch {
      /* editor disposed or monaco not ready */
    }
  }, [])

  const scheduleSyncScrollBeyond = useCallback(() => {
    if (syncRafRef.current) return
    syncRafRef.current = window.requestAnimationFrame(() => {
      syncRafRef.current = 0
      void syncScrollBeyond()
    })
  }, [syncScrollBeyond])

  useEffect(() => {
    scrollBeyondRef.current = null
    void syncScrollBeyond()
  }, [props.value, syncScrollBeyond])

  useEffect(() => () => {
    resizeObserverRef.current?.disconnect()
    resizeObserverRef.current = null
    if (syncRafRef.current) {
      window.cancelAnimationFrame(syncRafRef.current)
      syncRafRef.current = 0
    }
    // Drop the model when no editor still shows it, so closing the last tab for a file
    // releases its buffer instead of keeping it in Monaco's global model registry.
    const model = editorRef.current?.getModel?.()
    editorRef.current = null
    if (model && !isModelShownElsewhere(model)) {
      try {
        model.dispose()
      } catch {
        /* ignore */
      }
    }
  }, [])

  const handleMount = useCallback<OnMount>((ed, monaco) => {
    editorRef.current = ed
    scrollBeyondRef.current = null
    void syncScrollBeyond()
    resizeObserverRef.current?.disconnect()
    // Observe Monaco's *parent* container, not Monaco's own node. The editor node is
    // sized by Monaco itself and does not change when e.g. the explorer sidebar is
    // collapsed; the wrapping container is what actually resizes, and that is what
    // must trigger a relayout (same element Monaco's automaticLayout watches).
    const host = ed.getDomNode?.()?.parentElement
    if (host && typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(() => {
        // Replace Monaco's automaticLayout polling with observer-driven relayout.
        ed.layout?.()
        scheduleSyncScrollBeyond()
      })
      observer.observe(host)
      resizeObserverRef.current = observer
    }
    ed.updateOptions?.({ automaticLayout: false })
    // Monaco keeps a separate model per mount by default; share one model per URI so
    // reopening the same file never duplicates its buffer, and disposed models free memory.
    const uri = props.path ? monaco.Uri.parse(props.path) : undefined
    if (uri) {
      const existing = monaco.editor.getModel(uri)
      const model =
        existing ??
        monaco.editor.createModel(ed.getValue(), props.language as any, uri)
      ed.setModel(model)
    }
    props.onMount?.(ed, monaco)
  }, [props.onMount, scheduleSyncScrollBeyond, syncScrollBeyond])

  useEffect(() => {
    void ensureMonaco().catch((err) => {
      console.error('Monaco init failed', err)
    })
  }, [])

  useEffect(() => {
    if (ready) return
    return whenMonacoReady(() => setReady(true))
  }, [ready])

  if (!ready) {
    return (
      <div className="monaco-boot-host" style={{ height: props.height ?? '100%', position: 'relative', minHeight: 120 }}>
        <ViewerLoading visible label={t('app.editor.loading')} />
      </div>
    )
  }

  return (
    <Editor
      loading={
        <div style={{ height: '100%', minHeight: 120, position: 'relative' }}>
          <ViewerLoading visible label={t('app.editor.loading')} />
        </div>
      }
      {...props}
      onMount={handleMount}
      theme={darkMode ? 'vs-dark' : 'vs'}
      // Monaco flags full-width CJK punctuation as "ambiguous" and draws a box
      // around every one of them, which is pure noise in a document reader.
      // Callers can still opt back in through their own `options`.
      options={{ unicodeHighlight: { ambiguousCharacters: false }, ...props.options }}
    />
  )
}
