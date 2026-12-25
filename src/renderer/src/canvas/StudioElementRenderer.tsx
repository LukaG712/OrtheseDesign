import { type CSSProperties, type ReactNode } from 'react'
import NumberFlow from '@number-flow/react'
import {
  FREE_COMPONENT_PREVIEWS
} from '@boardui/components/application/docs/component-previews-free'
import type { PreviewHref } from '@boardui/components/application/docs/component-preview-hrefs'
import { Button as BoardUiButton } from '@boardui/components/base/buttons/button'
import { NumberField as BoardUiNumberField } from '@boardui/components/base/number-field/number-field'
import type { CanvasElement } from '../../../shared/schema'
import {
  isStudioBlockKind,
  isStudioChartKind,
  resolveStudioComponent,
  type StudioComponentKind
} from '../../../shared/studioCatalog'
import { AstryxElementRenderer } from './AstryxElementRenderer'
import { ExternalLibraryRenderer, isExternalLibraryItem } from './ExternalLibraryRenderer'
import { renderStudioBlock } from './StudioBlocksRenderer'
import { renderStudioChart } from './StudioChartsRenderer'

export type StudioRenderableItem = {
  name: string
  text?: string
  width: number
  height: number
  color?: string
  background?: string
  borderRadius?: number
  astryxComponent?: string
  astryxVariant?: string
  studioComponent?: string
  studioVariant?: string
  externalLibrary?: string
  externalComponent?: string
  externalVariant?: string
}

type StudioElementRendererProps = {
  item: StudioRenderableItem
  interactive?: boolean
  preview?: boolean
  onClick?: () => void
}

function firstLine(text: string | undefined, fallback: string): string {
  const clean = (text ?? '').split('\n')[0]?.trim()
  return clean || fallback
}

const BOARDUI_FREE_PREVIEW_MAP: Partial<Record<StudioComponentKind, PreviewHref>> = {
  accordion: '/components/accordion',
  announcement: '/components/announcement',
  avatar: '/components/avatar',
  breadcrumb: '/components/breadcrumb',
  button: '/components/button',
  'button-group': '/components/button-group',
  carousel: '/components/carousel',
  checkbox: '/components/checkbox',
  chip: '/components/chip',
  'close-button': '/components/close-button',
  'color-picker': '/components/color-picker',
  combobox: '/components/combobox',
  'command-palette': '/components/command-palette',
  'context-menu': '/components/context-menu',
  'date-calendar': '/components/date-calendar',
  'date-range-picker': '/components/date-picker',
  divider: '/components/divider',
  drawer: '/components/drawer',
  dropdown: '/components/dropdown',
  'file-upload': '/components/file-upload',
  input: '/components/input',
  'input-otp': '/components/input-otp',
  'link-button': '/components/link-button',
  meter: '/components/meter',
  modal: '/components/modal',
  notification: '/components/notification',
  'number-field': '/components/number-field',
  pagination: '/components/pagination',
  popover: '/components/popover',
  progress: '/components/progress',
  radio: '/components/radio',
  'search-field': '/components/search-field',
  'segmented-control': '/components/segmented-control',
  select: '/components/select',
  skeleton: '/components/skeleton',
  slider: '/components/slider',
  'social-button': '/components/social-button',
  spinner: '/components/spinner',
  switch: '/components/switch',
  table: '/components/table',
  tabs: '/components/tabs',
  'tag-group': '/components/tag-group',
  textarea: '/components/textarea',
  'time-field': '/components/time-field',
  toast: '/components/toast',
  'token-input': '/components/token-input',
  tooltip: '/components/tooltip',
  'tree-view': '/components/tree-view',
  // Application blocks & charts present in upstream BoardUI free repository
  'auth-card': '/components/auth-card',
  'schedule-board': '/components/date-picker',
  'data-grid': '/components/data-grid',
  'table-toolbar': '/components/data-table',
  'notification-center': '/components/notification-center',
  'preferences-dialog': '/components/settings-modal',
  'nav-rail': '/components/sidebar',
  'kpi-strip': '/components/stat-cards',
  'reasoning-trace': '/components/agent-thinking',
  'prompt-composer': '/components/chat-starter',
  'orders-volume': '/components/orders-chart-card',
  'revenue-combo': '/components/revenue-chart-card'
}

function renderUpstreamBoardUi(
  kind: StudioComponentKind,
  item: StudioRenderableItem,
  interactive: boolean,
  preview: boolean,
  onClick?: () => void
): ReactNode | null {
  if (kind === 'counter') {
    return (
      <div className="flex items-center justify-center gap-3 rounded-xl border border-border-button-default bg-background-primary-default px-4 py-2.5 text-text-primary">
        <span className="text-caption-1-medium text-text-secondary">
          {firstLine(item.text, 'Live Count')}
        </span>
        <span className="text-title-3-semibold tabular-nums">
          <NumberFlow value={1284} />
        </span>
      </div>
    )
  }

  if (kind === 'icon-button') {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <BoardUiButton
          variant="secondary"
          aria-label={firstLine(item.text, 'More options')}
          onClick={interactive ? onClick : undefined}
        >
          <svg aria-hidden="true" viewBox="0 0 20 20" width="16" height="16" fill="currentColor">
            <circle cx="4" cy="10" r="1.5" />
            <circle cx="10" cy="10" r="1.5" />
            <circle cx="16" cy="10" r="1.5" />
          </svg>
        </BoardUiButton>
      </div>
    )
  }

  if (!preview && kind === 'button') {
    const v = item.studioVariant
    const variant =
      v === 'secondary' || v === 'ghost' || v === 'danger' ? v : 'primary'
    return (
      <div className="flex h-full w-full items-center justify-center">
        <BoardUiButton variant={variant} onClick={interactive ? onClick : undefined}>
          {firstLine(item.text, 'Continue')}
        </BoardUiButton>
      </div>
    )
  }

  if (!preview && kind === 'number-field') {
    return (
      <div className="flex h-full w-full items-center justify-center px-2">
        <BoardUiNumberField
          label={firstLine(item.text, 'Seats')}
          defaultValue={5}
          minValue={0}
          maxValue={999}
        />
      </div>
    )
  }

  const href = BOARDUI_FREE_PREVIEW_MAP[kind]
  const PreviewComp = href ? FREE_COMPONENT_PREVIEWS[href] : undefined
  if (!PreviewComp) return null

  return (
    <div
      className="group/card relative h-full w-full min-h-[164px] overflow-hidden"
      onClick={interactive ? onClick : undefined}
    >
      <PreviewComp />
    </div>
  )
}

export function StudioElementRenderer({
  item,
  interactive = false,
  preview = false,
  onClick
}: StudioElementRendererProps) {
  if (isExternalLibraryItem(item)) {
    return (
      <ExternalLibraryRenderer
        item={item}
        interactive={interactive}
        preview={preview}
        onClick={onClick}
      />
    )
  }

  if (item.astryxComponent) {
    return (
      <AstryxElementRenderer
        element={item as CanvasElement}
        interactive={interactive}
        onClick={onClick}
      />
    )
  }

  const kind = resolveStudioComponent(item)
  if (!kind) return null

  const upstreamNode = renderUpstreamBoardUi(kind, item, interactive, preview, onClick)

  let node: ReactNode = upstreamNode
  if (!node) {
    if (isStudioBlockKind(kind)) {
      node = renderStudioBlock(kind, interactive)
    } else if (isStudioChartKind(kind)) {
      node = renderStudioChart(kind)
    }
  }

  if (!node) return null

  if (preview) {
    if (upstreamNode) {
      return (
        <div
          className="sk-preview-scaler"
          style={{
            width: '100%',
            height: '100%',
            position: 'relative',
            pointerEvents: interactive ? 'auto' : 'none'
          }}
        >
          {upstreamNode}
        </div>
      )
    }

    const isWide = isStudioBlockKind(kind) || isStudioChartKind(kind) || item.width > 340
    const scale = isWide ? Math.min(1, 272 / Math.max(item.width, 320)) : 1
    const scalerStyle: CSSProperties =
      scale < 0.96
        ? {
            width: Math.max(item.width, 320),
            transform: `scale(${scale.toFixed(3)})`,
            transformOrigin: 'center center',
            pointerEvents: interactive ? 'auto' : 'none'
          }
        : {
            width: '100%',
            maxWidth: Math.min(item.width, 280),
            pointerEvents: interactive ? 'auto' : 'none'
          }
    return (
      <div className="sk-preview-scaler">
        <div style={scalerStyle}>{node}</div>
      </div>
    )
  }

  return (
    <div
      className="sk-root"
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: interactive ? 'auto' : 'none'
      }}
    >
      <div style={{ width: '100%', height: upstreamNode ? '100%' : undefined }}>{node}</div>
    </div>
  )
}
