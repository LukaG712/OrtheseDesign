import { ipcRenderer, webFrame } from 'electron'
import type { LiveSourceLocation, SelectedLiveElement } from '../shared/liveEditing'

let selectMode = false
let overlay: HTMLDivElement | null = null

function ensureOverlay(): HTMLDivElement | null {
  if (!document.body) return null
  if (overlay && document.body.contains(overlay)) return overlay
  overlay = document.createElement('div')
  overlay.setAttribute('data-frontwork-overlay', 'true')
  Object.assign(overlay.style, {
    position: 'fixed',
    pointerEvents: 'none',
    zIndex: '2147483647',
    border: '2px solid #6f5be8',
    backgroundColor: 'rgba(111, 91, 232, 0.12)',
    borderRadius: '3px',
    display: 'none',
    boxSizing: 'border-box'
  })
  document.body.appendChild(overlay)
  return overlay
}

function parseOid(raw: string | null): LiveSourceLocation | undefined {
  if (!raw) return undefined
  const match = raw.match(/^(.*):(\d+):(\d+)$/)
  if (!match) return undefined
  return { filePath: match[1], line: Number(match[2]), column: Number(match[3]) }
}

async function resolveMainWorldFiberSource(clientX: number, clientY: number): Promise<LiveSourceLocation | undefined> {
  const safeX = Number.isFinite(clientX) ? clientX : 0
  const safeY = Number.isFinite(clientY) ? clientY : 0
  try {
    const result = await webFrame.executeJavaScript(`(() => {
      try {
        const el = document.elementFromPoint(${safeX}, ${safeY});
        if (!el) return null;
        const fiberKey = Object.keys(el).find((k) => k.startsWith('__reactFiber$'));
        if (!fiberKey) return null;
        let fiber = el[fiberKey];
        let depth = 0;
        while (fiber && depth < 12) {
          const ds = fiber._debugSource;
          if (ds && typeof ds.fileName === 'string' && typeof ds.lineNumber === 'number') {
            return {
              filePath: ds.fileName,
              line: ds.lineNumber,
              column: typeof ds.columnNumber === 'number' ? ds.columnNumber : 0
            };
          }
          fiber = fiber.return;
          depth += 1;
        }
        return null;
      } catch {
        return null;
      }
    })()`) as LiveSourceLocation | null
    if (result && typeof result.filePath === 'string' && typeof result.line === 'number') {
      return result
    }
  } catch {
    // Ignore main-world evaluation failure in restricted frames
  }
  return undefined
}

async function inspectElement(element: HTMLElement, clientX: number, clientY: number): Promise<SelectedLiveElement> {
  const oidHost = element.closest('[data-fw-oid]') as HTMLElement | null
  const targetElement = oidHost ?? element
  const styles = window.getComputedStyle(targetElement)
  const source =
    parseOid(oidHost?.getAttribute('data-fw-oid') ?? null) ??
    (await resolveMainWorldFiberSource(clientX, clientY))
  const directText = Array.from(targetElement.childNodes)
    .filter((node) => node.nodeType === Node.TEXT_NODE)
    .map((node) => node.textContent ?? '')
    .join('')
    .trim()

  return {
    tagName: targetElement.tagName.toLowerCase(),
    className: typeof targetElement.className === 'string' ? targetElement.className : '',
    textContent: directText,
    computedStyles: {
      color: styles.color,
      backgroundColor: styles.backgroundColor,
      fontSize: styles.fontSize,
      padding: styles.padding,
      borderRadius: styles.borderRadius
    },
    source
  }
}

ipcRenderer.on('frontwork:set-select-mode', (_event, enabled: boolean) => {
  selectMode = Boolean(enabled)
  if (!selectMode && overlay) overlay.style.display = 'none'
})

window.addEventListener('mousemove', (event) => {
  if (!selectMode) return
  const target = event.target as HTMLElement | null
  if (!target || target === overlay) return
  const box = ensureOverlay()
  if (!box) return
  const rect = target.getBoundingClientRect()
  box.style.display = 'block'
  box.style.left = `${rect.left}px`
  box.style.top = `${rect.top}px`
  box.style.width = `${rect.width}px`
  box.style.height = `${rect.height}px`
}, true)

window.addEventListener('click', (event) => {
  if (!selectMode) return
  const target = event.target as HTMLElement | null
  if (!target || target === overlay) return
  event.preventDefault()
  event.stopPropagation()
  const { clientX, clientY } = event
  void inspectElement(target, clientX, clientY).then((selected) => {
    ipcRenderer.sendToHost('frontwork:element-selected', selected)
  })
}, true)
