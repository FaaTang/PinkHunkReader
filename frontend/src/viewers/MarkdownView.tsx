import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MonacoEditor } from '../components/MonacoEditor'
import { GoToButton } from '../components/GoToButton'
import { MdOutline, parseMdHeadings } from '../components/MdOutline'
import { MdViewModeToggle, type MdViewMode } from '../components/MdViewModeToggle'
import { MarkdownPreview } from './MarkdownPreview'
import { usePersistedOutlineOpen } from '../hooks/usePersistedOutlineOpen'
import { useT } from '../i18n'
import { useRegisterGoTo } from '../settings/AppSettingsContext'
import { scrollPreviewToHeading } from '../utils/mdHeadingAnchor'
import './viewers.css'

interface Props {
  path: string
  content: string
  editable: boolean
  /** False while the tab is kept mounted but hidden. */
  active?: boolean
  onChange: (v: string) => void
}

export function MarkdownView({ path, content, editable, active = true, onChange }: Props) {
  const t = useT()
  const editorRef = useRef<any>(null)
  const previewRef = useRef<HTMLDivElement>(null)
  const [activeLine, setActiveLine] = useState(1)
  const [mode, setMode] = useState<MdViewMode>('split')
  const [outlineOpen, setOutlineOpen] = usePersistedOutlineOpen(path, true)
  const headings = useMemo(() => parseMdHeadings(content), [content])

  useEffect(() => {
    const ed = editorRef.current
    if (!ed) return
    let timer = 0
    const syncLine = () => {
      const ranges = ed.getVisibleRanges?.() as { startLineNumber: number }[] | undefined
      const top = ranges?.[0]?.startLineNumber ?? 1
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setActiveLine(top), 120)
    }
    const d = ed.onDidScrollChange?.(syncLine)
    syncLine()
    return () => {
      window.clearTimeout(timer)
      d?.dispose?.()
    }
  }, [content])

  const jumpToLine = useCallback((line: number, title: string) => {
    const ed = editorRef.current
    ed?.revealLineNearTop?.(line)
    setActiveLine(line)
    const root = previewRef.current
    if (!root) return
    const heads = root.querySelectorAll('h1,h2,h3,h4,h5,h6')
    for (const h of Array.from(heads)) {
      if (h instanceof HTMLElement && (h.textContent ?? '').trim() === title) {
        scrollPreviewToHeading(h)
        break
      }
    }
  }, [])

  const lineCount = useMemo(() => Math.max(1, content.split(/\r?\n/).length), [content])
  // Hidden tabs unmount Monaco (content lives in props); only the active tab holds an editor.
  const editorMounted = active
  // Relayout Monaco after showing the edit pane again (or revealing a hidden tab).
  useEffect(() => {
    if (!active || mode === 'preview') return
    const t = window.setTimeout(() => editorRef.current?.layout?.(), 0)
    return () => window.clearTimeout(t)
  }, [mode, active])

  useRegisterGoTo(
    active
      ? {
          kind: 'line',
          current: activeLine,
          max: lineCount,
          go: (n) => {
            const ed = editorRef.current
            const line = Math.min(lineCount, Math.max(1, n))
            ed?.revealLineNearTop?.(line)
            ed?.setPosition?.({ lineNumber: line, column: 1 })
            setActiveLine(line)
          },
        }
      : null,
  )

  return (
    <div className="viewer-single">
      <div className="md-view-bar">
        <GoToButton />
        <button
          type="button"
          className={`toolbar-btn${outlineOpen && headings.length > 0 ? ' active-toggle' : ''}`}
          disabled={headings.length === 0}
          onClick={() => setOutlineOpen((o) => !o)}
          title={
            headings.length
              ? outlineOpen
                ? t('viewers.mdOutline.hide')
                : t('viewers.mdOutline.show')
              : t('viewers.mdOutline.noHeadings')
          }
        >
          {outlineOpen && headings.length > 0
            ? t('viewers.mdOutline.hide')
            : t('viewers.mdOutline.label')}
        </button>
        <MdViewModeToggle mode={mode} onChange={setMode} />
        <span style={{ flex: 1 }} />
        <span style={{ fontSize: 11, color: 'var(--ph-fg-4)' }}>
          {mode === 'split'
            ? t('viewers.mdView.split')
            : mode === 'edit'
              ? t('viewers.mdView.editOnly')
              : t('viewers.mdView.previewOnly')}
        </span>
      </div>
      <div className="md-body">
        <MdOutline
          headings={headings}
          activeLine={activeLine}
          open={outlineOpen}
          onSelect={jumpToLine}
        />
        <div className={`viewer-split mode-${mode}`}>
          <div className="viewer-pane viewer-pane-edit">
            <div className="pane-label">{t('viewers.mdView.paneEdit')}</div>
            <div className="editor-wrap">
              {editorMounted ? <MonacoEditor
                path={path}
                height="100%"
                language="markdown"
                theme="light"
                value={content}
                onMount={(ed) => {
                  editorRef.current = ed
                }}
                onChange={(v) => {
                  if (editable) onChange(v ?? '')
                }}
                options={{
                  readOnly: !editable,
                  minimap: { enabled: false },
                  automaticLayout: false,
                  glyphMargin: false,
                  lineNumbersMinChars: 3,
                  scrollBeyondLastLine: false,
                  quickSuggestions: false,
                  wordBasedSuggestions: 'off',
                  hover: { enabled: false },
                  codeLens: false,
                  'semanticHighlighting.enabled': false,
                  bracketPairColorization: { enabled: false },
                  occurrencesHighlight: 'off',
                  selectionHighlight: false,
                  fontSize: 13,
                  wordWrap: 'on',
                }}
              /> : null}
            </div>
          </div>
          <div className="viewer-pane viewer-pane-preview">
            <div className="pane-label">{t('viewers.mdView.panePreview')}</div>
            <div className="preview-wrap" ref={previewRef}>
              <MarkdownPreview content={content} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
