import { parse } from '@babel/parser'
import type { JSXAttribute, JSXElement, JSXOpeningElement, Node, StringLiteral } from '@babel/types'
import MagicString from 'magic-string'
import { twMerge } from 'tailwind-merge'

export type PatchOptions = {
  line: number
  column: number
  classChanges?: string[]
  textContent?: string
}

export type PatchResult =
  | { ok: true; code: string; summary: string }
  | { ok: false; error: string }

function findClassNameAttr(opening: JSXOpeningElement): JSXAttribute | undefined {
  return opening.attributes.find(
    (attr): attr is JSXAttribute => attr.type === 'JSXAttribute' && attr.name.type === 'JSXIdentifier' && attr.name.name === 'className'
  )
}

function escapeStringLiteral(value: string, quote: string): string {
  const escaped = value
    .replace(/\\/g, '\\\\')
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
  return quote === "'" ? escaped.replace(/'/g, "\\'") : escaped.replace(/"/g, '\\"')
}

function escapeJsxText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\{/g, '&#123;')
    .replace(/\}/g, '&#125;')
}

function walkAst(node: unknown, visit: (node: Node) => void): void {
  if (!node || typeof node !== 'object') return
  if (Array.isArray(node)) {
    for (const item of node) walkAst(item, visit)
    return
  }
  const candidate = node as Record<string, unknown>
  if (typeof candidate.type === 'string') {
    visit(candidate as unknown as Node)
  }
  for (const [key, value] of Object.entries(candidate)) {
    if (key === 'loc' || key === 'start' || key === 'end' || key === 'extra' || key === 'tokens' || key === 'comments') continue
    if (value && typeof value === 'object') {
      walkAst(value, visit)
    }
  }
}

/**
 * Surgically patches Tailwind classes and/or static text content on a JSX element
 * at the given (line, column) using Babel AST + MagicString so surrounding formatting
 * and comments are preserved untouched.
 */
export function patchJsxElement(sourceCode: string, options: PatchOptions): PatchResult {
  let ast: unknown
  try {
    ast = parse(sourceCode, {
      sourceType: 'module',
      plugins: ['jsx', 'typescript']
    })
  } catch (error) {
    return { ok: false, error: `Could not parse source file: ${error instanceof Error ? error.message : 'syntax error'}` }
  }

  let matchedElement: JSXElement | null = null
  let bestColumnDistance = Number.POSITIVE_INFINITY

  walkAst(ast, (node) => {
    if (node.type !== 'JSXElement') return
    const loc = node.openingElement.loc
    if (!loc || loc.start.line !== options.line) return
    // Babel columns are 0-based; Vite/React source maps can be 0- or 1-based.
    const distance = Math.min(
      Math.abs(loc.start.column - options.column),
      Math.abs(loc.start.column + 1 - options.column)
    )
    if (distance <= 2 && distance < bestColumnDistance) {
      bestColumnDistance = distance
      matchedElement = node
    }
  })

  if (!matchedElement) {
    return { ok: false, error: `No JSX element found at line ${options.line}, column ${options.column}.` }
  }

  const element: JSXElement = matchedElement
  const opening = element.openingElement
  const magic = new MagicString(sourceCode)
  const summaries: string[] = []

  if (options.classChanges && options.classChanges.length > 0) {
    const classAttr = findClassNameAttr(opening)
    const incoming = options.classChanges.filter((c) => c.trim().length > 0)

    if (incoming.length > 0) {
      if (!classAttr) {
        const openingWithGenerics = opening as JSXOpeningElement & { typeArguments?: { end?: number | null } | null }
        const insertPos = (openingWithGenerics.typeArguments ?? opening.typeParameters ?? opening.name).end
        if (insertPos == null) return { ok: false, error: 'Could not determine JSX tag position.' }
        const merged = twMerge(...incoming)
        magic.appendLeft(insertPos, ` className="${escapeStringLiteral(merged, '"')}"`)
        summaries.push(`added className="${merged}"`)
      } else if (classAttr.value?.type === 'StringLiteral' && classAttr.value.start != null && classAttr.value.end != null) {
        const rawLiteral = sourceCode.slice(classAttr.value.start, classAttr.value.end)
        const quote = rawLiteral.startsWith("'") ? "'" : '"'
        const merged = twMerge(classAttr.value.value, ...incoming)
        magic.overwrite(classAttr.value.start, classAttr.value.end, `${quote}${escapeStringLiteral(merged, quote)}${quote}`)
        summaries.push(`updated classes (${incoming.join(' ')})`)
      } else if (
        classAttr.value?.type === 'JSXExpressionContainer' &&
        classAttr.value.expression.type === 'CallExpression' &&
        classAttr.value.expression.callee.type === 'Identifier' &&
        ['cn', 'clsx', 'classNames', 'twMerge'].includes(classAttr.value.expression.callee.name)
      ) {
        const callExpr = classAttr.value.expression
        const calleeName = classAttr.value.expression.callee.name
        const stringArgs = callExpr.arguments.filter(
          (arg): arg is StringLiteral => arg.type === 'StringLiteral'
        )
        const targetStringArg = stringArgs[stringArgs.length - 1]
        if (targetStringArg && targetStringArg.start != null && targetStringArg.end != null) {
          const rawLiteral = sourceCode.slice(targetStringArg.start, targetStringArg.end)
          const quote = rawLiteral.startsWith("'") ? "'" : '"'
          const merged = twMerge(targetStringArg.value, ...incoming)
          magic.overwrite(targetStringArg.start, targetStringArg.end, `${quote}${escapeStringLiteral(merged, quote)}${quote}`)
          summaries.push(`updated ${calleeName}() classes (${incoming.join(' ')})`)
        } else if (callExpr.end != null && callExpr.arguments.length > 0) {
          const merged = twMerge(...incoming)
          magic.appendLeft(callExpr.end - 1, `, "${escapeStringLiteral(merged, '"')}"`)
          summaries.push(`appended ${calleeName}() classes (${incoming.join(' ')})`)
        } else {
          return { ok: false, error: 'Cannot safely patch dynamic className expression without a static string base.' }
        }
      } else {
        return { ok: false, error: 'Cannot safely patch dynamic className expression.' }
      }
    }
  }

  if (options.textContent !== undefined) {
    if (opening.selfClosing || !element.closingElement) {
      return { ok: false, error: 'Cannot set text content on a self-closing JSX element.' }
    }
    const hasDynamicOrNested = element.children.some((child) => child.type !== 'JSXText')
    if (hasDynamicOrNested) {
      return { ok: false, error: 'Cannot edit dynamic JSX expression or nested elements safely.' }
    }
    const contentStart = opening.end
    const contentEnd = element.closingElement.start
    if (contentStart == null || contentEnd == null) {
      return { ok: false, error: 'Could not determine JSX text bounds.' }
    }
    magic.overwrite(contentStart, contentEnd, escapeJsxText(options.textContent))
    summaries.push(`updated text to "${options.textContent}"`)
  }

  if (summaries.length === 0) {
    return { ok: false, error: 'No visual changes were specified.' }
  }

  return {
    ok: true,
    code: magic.toString(),
    summary: summaries.join(', ')
  }
}
