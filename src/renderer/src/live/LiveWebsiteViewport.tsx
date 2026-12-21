import { useEffect, useRef } from 'react'
import type { SelectedLiveElement } from '../../../shared/liveEditing'

type LiveWebsiteViewportProps = {
  url: string
  reloadKey: string
  title: string
  selectMode: boolean
  onElementSelected: (element: SelectedLiveElement) => void
}

type ElectronWebviewElement = HTMLElement & {
  send?: (channel: string, ...args: unknown[]) => void
}

/**
 * Renders an Electron <webview> (with loopback-only previewPreload IPC) when running inside
 * Electron, and falls back to a sandboxed <iframe> in jsdom/browser environments.
 */
export function LiveWebsiteViewport({
  url,
  reloadKey,
  title,
  selectMode,
  onElementSelected
}: LiveWebsiteViewportProps) {
  const webviewRef = useRef<ElectronWebviewElement | null>(null)
  const selectModeRef = useRef(selectMode)
  selectModeRef.current = selectMode
  const onElementSelectedRef = useRef(onElementSelected)
  onElementSelectedRef.current = onElementSelected

  const useElectronWebview = typeof window !== 'undefined' &&
    window.frontwork?.platform !== 'test' &&
    Boolean(window.frontwork?.liveCode)

  useEffect(() => {
    const view = webviewRef.current
    if (!useElectronWebview || !view) return

    const handleIpcMessage = (event: Event) => {
      const ipcEvent = event as Event & { channel?: string; args?: unknown[] }
      if (ipcEvent.channel === 'frontwork:element-selected' && ipcEvent.args?.[0]) {
        onElementSelectedRef.current(ipcEvent.args[0] as SelectedLiveElement)
      }
    }

    const handleDomReady = () => {
      view.send?.('frontwork:set-select-mode', selectModeRef.current)
    }

    view.addEventListener('ipc-message', handleIpcMessage)
    view.addEventListener('dom-ready', handleDomReady)
    return () => {
      view.removeEventListener('ipc-message', handleIpcMessage)
      view.removeEventListener('dom-ready', handleDomReady)
    }
  }, [useElectronWebview, reloadKey])

  useEffect(() => {
    const view = webviewRef.current
    if (!useElectronWebview || !view) return
    try {
      view.send?.('frontwork:set-select-mode', selectMode)
    } catch {
      // Webview may still be initializing; dom-ready will sync selectMode.
    }
  }, [useElectronWebview, selectMode])

  if (useElectronWebview) {
    // Electron's <webview> custom element is guarded by main's will-attach-webview loopback policy.
    const WebviewTag = 'webview' as unknown as React.ElementType
    return (
      <WebviewTag
        key={reloadKey}
        ref={webviewRef}
        className="website-preview-frame"
        title={title}
        src={url}
      />
    )
  }

  return (
    <iframe
      key={reloadKey}
      className="website-preview-frame"
      title={title}
      src={url}
      sandbox="allow-forms allow-scripts allow-same-origin"
      referrerPolicy="no-referrer"
    />
  )
}
