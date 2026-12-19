import { lazy, Suspense, type ComponentType } from 'react'
import type { OpenTab } from '../types'
import { MarkdownView } from '../viewers/MarkdownView'
import { TextView } from '../viewers/TextView'
import { PagedMarkdown } from '../viewers/PagedMarkdown'
import { PagedText } from '../viewers/PagedText'
import { ImageView } from '../viewers/ImageView'
import { UnsupportedView } from '../viewers/UnsupportedView'
import { ViewerLoading } from './ViewerLoading'
import './ViewerHost.css'

// Heavy parsers (pdf.js ~1MB, xlsx, mammoth) are split into their own chunks and only
// downloaded + evaluated when a tab of that kind is actually opened.
const PdfView = lazy(() => import('../viewers/PdfView').then((m) => ({ default: m.PdfView })))
const WordView = lazy(() => import('../viewers/WordView').then((m) => ({ default: m.WordView })))
const ExcelView = lazy(() => import('../viewers/ExcelView').then((m) => ({ default: m.ExcelView })))

function Deferred({
  fallback,
  children,
}: {
  fallback: NonNullable<React.ReactNode>
  children: React.ReactNode
}) {
  return <Suspense fallback={fallback}>{children}</Suspense>
}

const chunkFallback = (
  <div className="monaco-boot-host" style={{ height: '100%', position: 'relative', minHeight: 120 }}>
    <ViewerLoading visible />
  </div>
)

interface Props {
  tab: OpenTab
  /** False when the tab is kept mounted but hidden (preserve scroll / editor state). */
  active: boolean
  onChange: (content: string) => void
  onDirty: (dirty: boolean) => void
  registerSave: (fn: (() => Promise<void>) | null) => void
}

/** Large text/markdown use viewport-sized paging; still editable + saveable. */
export function ViewerHost({ tab, active, onChange, onDirty, registerSave }: Props) {
  return (
    <div className="viewer-host">
      {tab.kind === 'markdown'
        ? tab.largeMode
          ? (
            <PagedMarkdown
              path={tab.path}
              active={active}
              onDirty={onDirty}
              registerSave={registerSave}
            />
          )
          : (
            <MarkdownView
              path={tab.path}
              content={tab.content}
              editable={tab.editable}
              active={active}
              onChange={onChange}
            />
          )
        : null}
      {tab.kind === 'text'
        ? tab.largeMode
          ? (
            <PagedText
              path={tab.path}
              active={active}
              onDirty={onDirty}
              registerSave={registerSave}
            />
          )
          : (
            <TextView
              content={tab.content}
              editable={tab.editable}
              path={tab.path}
              name={tab.name}
              languageHint={tab.languageHint}
              autoFocus={Boolean(tab.untitled) && active}
              active={active}
              onChange={onChange}
            />
          )
        : null}
      {tab.kind === 'pdf' ? (
        active ? (
          <Deferred fallback={chunkFallback}>
            <PdfView path={tab.path} active={active} />
          </Deferred>
        ) : null
      ) : null}
      {tab.kind === 'image'
        ? active
          ? <ImageView path={tab.path} name={tab.name} />
          : null
        : null}
      {tab.kind === 'word' ? (
        active ? (
          <Deferred fallback={chunkFallback}>
            <WordView path={tab.path} name={tab.name} active={active} />
          </Deferred>
        ) : null
      ) : null}
      {tab.kind === 'excel' ? (
        active ? (
          <Deferred fallback={chunkFallback}>
            <ExcelView path={tab.path} name={tab.name} />
          </Deferred>
        ) : null
      ) : null}
      {tab.kind === 'unknown' ? <UnsupportedView name={tab.name} /> : null}
    </div>
  )
}
