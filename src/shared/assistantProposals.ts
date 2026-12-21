import type { VisualPatchRequest } from './liveEditing'

export type AssistantProposal = {
  rationale: string
  patches: VisualPatchRequest[]
}

export const SAFE_CLASS_TOKEN = /^[!a-zA-Z0-9_:[\]#./()%+,~=-]+$/

/**
 * Strictly validates an untrusted assistant response before any patch can be staged
 * into ChangeSetManager for user diff review.
 */
export function parseAssistantProposal(raw: unknown): { ok: true; proposal: AssistantProposal } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Assistant proposal must be a JSON object.' }
  }
  const obj = raw as Record<string, unknown>
  const rationale = typeof obj.rationale === 'string' ? obj.rationale.trim() : ''
  if (!Array.isArray(obj.patches) || obj.patches.length === 0) {
    return { ok: false, error: 'Assistant proposal must contain at least one patch.' }
  }

  const patches: VisualPatchRequest[] = []
  for (const item of obj.patches) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return { ok: false, error: 'Each patch must be an object.' }
    }
    const patch = item as Record<string, unknown>
    if (typeof patch.filePath !== 'string' || !patch.filePath.trim() || patch.filePath.includes('..')) {
      return { ok: false, error: 'Patch filePath must be a valid project-relative path.' }
    }
    if (typeof patch.line !== 'number' || !Number.isInteger(patch.line) || patch.line < 1) {
      return { ok: false, error: 'Patch line must be a positive integer.' }
    }
    if (typeof patch.column !== 'number' || !Number.isInteger(patch.column) || patch.column < 0) {
      return { ok: false, error: 'Patch column must be a non-negative integer.' }
    }

    let classChanges: string[] | undefined
    if (patch.classChanges !== undefined) {
      if (!Array.isArray(patch.classChanges) || !patch.classChanges.every((c) => typeof c === 'string' && SAFE_CLASS_TOKEN.test(c))) {
        return { ok: false, error: 'Patch classChanges must contain valid Tailwind class tokens.' }
      }
      classChanges = patch.classChanges
    }

    let textContent: string | undefined
    if (patch.textContent !== undefined) {
      if (
        typeof patch.textContent !== 'string' ||
        patch.textContent.length > 2000 ||
        /[\0<>\{\}\u2028\u2029]/.test(patch.textContent)
      ) {
        return { ok: false, error: 'Patch textContent must be plain text up to 2000 characters without raw JSX syntax or control characters.' }
      }
      textContent = patch.textContent
    }

    if (!classChanges?.length && textContent === undefined) {
      return { ok: false, error: 'Each patch must specify classChanges or textContent.' }
    }

    patches.push({
      filePath: patch.filePath.trim(),
      line: patch.line,
      column: patch.column,
      classChanges,
      textContent
    })
  }

  return { ok: true, proposal: { rationale: rationale || 'Proposed visual update', patches } }
}
