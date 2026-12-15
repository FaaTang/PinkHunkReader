import { useCallback, useEffect, useRef, useState } from 'react'
import Editor, { loader, type EditorProps, type OnMount } from '@monaco-editor/react'
import { ViewerLoading } from './ViewerLoading'
import { ensureMonaco, isMonacoReady, whenMonacoReady } from '../monaco'
import { useT } from '../i18n'
import { useAppSettings } from '../settings/AppSettingsContext'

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
  }, [])

  const handleMount = useCallback<OnMount>((ed, monaco) => {
    editorRef.current = ed
    scrollBeyondRef.current = null
    void syncScrollBeyond()
    resizeObserverRef.current?.disconnect()
    const dom = ed.getDomNode?.()
    if (dom && typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(() => {
        scheduleSyncScrollBeyond()
      })
      observer.observe(dom)
      resizeObserverRef.current = observer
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
