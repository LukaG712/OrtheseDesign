import { useEffect } from 'react'
import type { ChangeSetSummary } from '../../../shared/liveEditing'

type DiffReviewModalProps = {
  changeSet: ChangeSetSummary
  applying: boolean
  feedback?: { type: 'success' | 'error'; message: string } | null
  onApply: () => void
  onDiscard: () => void
  onRevert: () => void
  onClose: () => void
}

export function DiffReviewModal({
  changeSet,
  applying,
  feedback,
  onApply,
  onDiscard,
  onRevert,
  onClose
}: DiffReviewModalProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !applying) {
        event.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [applying, onClose])

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Review code changes"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !applying) onClose()
      }}
    >
      <div className="export-modal diff-review-modal">
        <header className="export-modal-header">
          <div>
            <h2>Review proposed code changes</h2>
            <p>Orthese Design never overwrites files silently. Review every diff before applying to your project.</p>
          </div>
          <button className="layer-mini-button" aria-label="Close diff review" disabled={applying} onClick={onClose}>×</button>
        </header>

        <div className="diff-review-body">
          {changeSet.externalChanges.length > 0 && (
            <div className="diff-conflict-banner" role="alert">
              External changes detected in: {changeSet.externalChanges.join(', ')}. Applying will abort if any staged file was modified on disk.
            </div>
          )}

          {feedback && (
            <div className={`diff-feedback-banner ${feedback.type === 'error' ? 'is-error' : 'is-success'}`} role={feedback.type === 'error' ? 'alert' : 'status'}>
              {feedback.message}
            </div>
          )}

          {changeSet.diffs.length === 0 ? (
            <p className="diff-empty-note">No pending code changes staged.</p>
          ) : (
            changeSet.diffs.map((fileDiff) => (
              <section className="diff-file-card" key={fileDiff.relativePath}>
                <header className="diff-file-header">
                  <strong>{fileDiff.relativePath}</strong>
                  <span>{fileDiff.summary}</span>
                </header>
                <pre className="diff-code-block">
                  {fileDiff.unifiedDiff.split('\n').map((line, index) => {
                    const cls = line.startsWith('+') && !line.startsWith('+++')
                      ? 'diff-line-add'
                      : line.startsWith('-') && !line.startsWith('---')
                        ? 'diff-line-del'
                        : line.startsWith('@@')
                          ? 'diff-line-hunk'
                          : ''
                    return <div className={cls} key={index}>{line}</div>
                  })}
                </pre>
              </section>
            ))
          )}
        </div>

        <footer className="export-modal-footer">
          <span className="export-filename">
            {changeSet.diffs.length} file{changeSet.diffs.length === 1 ? '' : 's'} staged
          </span>
          <div className="export-modal-actions">
            {changeSet.canRevert && (
              <button className="secondary-button" disabled={applying} onClick={onRevert}>Revert last apply</button>
            )}
            <button className="secondary-button" disabled={applying || changeSet.diffs.length === 0} onClick={onDiscard}>Discard</button>
            <button className="primary-button" disabled={applying || changeSet.diffs.length === 0} onClick={onApply}>
              {applying ? 'Applying…' : 'Apply changes'}
            </button>
          </div>
        </footer>
      </div>
    </div>
  )
}
