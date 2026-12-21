export const STUDIO_BASE_COMPONENTS = [
  'accordion',
  'announcement',
  'avatar',
  'breadcrumb',
  'button',
  'button-group',
  'carousel',
  'checkbox',
  'chip',
  'close-button',
  'color-picker',
  'combobox',
  'command-palette',
  'context-menu',
  'counter',
  'date-calendar',
  'date-range-picker',
  'divider',
  'drawer',
  'dropdown',
  'file-upload',
  'icon-button',
  'input',
  'input-otp',
  'link-button',
  'meter',
  'modal',
  'notification',
  'number-field',
  'pagination',
  'popover',
  'progress',
  'radio',
  'search-field',
  'segmented-control',
  'select',
  'skeleton',
  'slider',
  'social-button',
  'spinner',
  'switch',
  'table',
  'tabs',
  'tag-group',
  'textarea',
  'time-field',
  'toast',
  'token-input',
  'tooltip',
  'tree-view'
] as const

export const STUDIO_BLOCK_COMPONENTS = [
  'agent-builder',
  'context-quota',
  'agent-progress',
  'reasoning-trace',
  'auth-card',
  'schedule-board',
  'prompt-composer',
  'attachment-tray',
  'agent-status-strip',
  'composer-controls',
  'data-grid',
  'table-toolbar',
  'notification-center',
  'setup-stepper',
  'preferences-dialog',
  'nav-rail',
  'kpi-strip',
  'execution-checklist',
  'research-sources'
] as const

export const STUDIO_CHART_COMPONENTS = [
  'goal-rings',
  'velocity-area',
  'ranked-bars',
  'revenue-combo',
  'activity-heatmap',
  'payouts-bars',
  'conversion-funnel',
  'hourly-heatmap',
  'growth-line',
  'peak-days-calendar',
  'orders-volume',
  'benchmark-radar',
  'radial-gauge',
  'gross-net-revenue',
  'cashflow-sankey',
  'latency-scatter',
  'health-gauge',
  'pipeline-bars',
  'weekly-activity'
] as const

export const STUDIO_ALL_COMPONENTS = [
  ...STUDIO_BASE_COMPONENTS,
  ...STUDIO_BLOCK_COMPONENTS,
  ...STUDIO_CHART_COMPONENTS
] as const

export type StudioBaseKind = (typeof STUDIO_BASE_COMPONENTS)[number]
export type StudioBlockKind = (typeof STUDIO_BLOCK_COMPONENTS)[number]
export type StudioChartKind = (typeof STUDIO_CHART_COMPONENTS)[number]
export type StudioComponentKind = (typeof STUDIO_ALL_COMPONENTS)[number]

const STUDIO_KIND_SET = new Set<string>(STUDIO_ALL_COMPONENTS)
const STUDIO_BLOCK_SET = new Set<string>(STUDIO_BLOCK_COMPONENTS)
const STUDIO_CHART_SET = new Set<string>(STUDIO_CHART_COMPONENTS)

/**
 * Maps Orthese Design Studio Kit component names to their structured
 * StudioComponentKind so previously-installed library items automatically
 * render with upgraded BoardUI-faithful visuals.
 */
export const STUDIO_NAME_TO_KIND: Record<string, StudioComponentKind> = {
  // Base (50)
  'Studio · Accordion Panel': 'accordion',
  'Studio · Announcement Strip': 'announcement',
  'Studio · Avatar Monogram': 'avatar',
  'Studio · Breadcrumb Trail': 'breadcrumb',
  'Studio · Primary Button': 'button',
  'Studio · Segmented Button Row': 'button-group',
  'Studio · Carousel Showcase': 'carousel',
  'Studio · Checkbox Setting': 'checkbox',
  'Studio · Status Chip': 'chip',
  'Studio · Dismiss Icon Button': 'close-button',
  'Studio · Color Swatch Picker': 'color-picker',
  'Studio · Searchable Combobox': 'combobox',
  'Studio · Command Palette': 'command-palette',
  'Studio · Context Action Menu': 'context-menu',
  'Studio · Numeric Counter Pill': 'counter',
  'Studio · Month Calendar Grid': 'date-calendar',
  'Studio · Date Range Trigger': 'date-range-picker',
  'Studio · Hairline Divider': 'divider',
  'Studio · Inspector Slide Drawer': 'drawer',
  'Studio · Permissions Dropdown': 'dropdown',
  'Studio · Asset Upload Zone': 'file-upload',
  'Studio · Square Icon Action': 'icon-button',
  'Studio · Labeled Text Input': 'input',
  'Studio · Verification OTP Input': 'input-otp',
  'Studio · Inline Action Link': 'link-button',
  'Studio · Capacity Meter': 'meter',
  'Studio · Confirmation Dialog': 'modal',
  'Studio · Activity Notification': 'notification',
  'Studio · Stepper Number Input': 'number-field',
  'Studio · Page Pagination Bar': 'pagination',
  'Studio · Metric Info Popover': 'popover',
  'Studio · Linear Progress Bar': 'progress',
  'Studio · Radio Selector': 'radio',
  'Studio · Quick Search Input': 'search-field',
  'Studio · Pill Switcher': 'segmented-control',
  'Studio · Dropdown Select': 'select',
  'Studio · Shimmer Skeleton': 'skeleton',
  'Studio · Precision Slider': 'slider',
  'Studio · OAuth Provider Button': 'social-button',
  'Studio · Status Spinner Pill': 'spinner',
  'Studio · Toggle Switch Row': 'switch',
  'Studio · Table Row Item': 'table',
  'Studio · Section Tabs': 'tabs',
  'Studio · Removable Tag Group': 'tag-group',
  'Studio · Multiline Textarea': 'textarea',
  'Studio · Schedule Time Field': 'time-field',
  'Studio · Floating Toast Pill': 'toast',
  'Studio · Mention Token Field': 'token-input',
  'Studio · Shortcut Tooltip': 'tooltip',
  'Studio · File Tree Explorer': 'tree-view',
  // Blocks (19)
  'Studio · Agent Builder Card': 'agent-builder',
  'Studio · Context & Quota Card': 'context-quota',
  'Studio · Agent Run Progress': 'agent-progress',
  'Studio · Reasoning Trace Card': 'reasoning-trace',
  'Studio · Sign-In Auth Card': 'auth-card',
  'Studio · Team Schedule Board': 'schedule-board',
  'Studio · Prompt Composer Bar': 'prompt-composer',
  'Studio · Attachment Tray': 'attachment-tray',
  'Studio · Agent Status Strip': 'agent-status-strip',
  'Studio · Composer Controls Panel': 'composer-controls',
  'Studio · Analytics Data Grid': 'data-grid',
  'Studio · Table Action Toolbar': 'table-toolbar',
  'Studio · Inbox Notification Panel': 'notification-center',
  'Studio · Setup Stepper Card': 'setup-stepper',
  'Studio · Preferences Dialog': 'preferences-dialog',
  'Studio · Obsidian Navigation Rail': 'nav-rail',
  'Studio · KPI Metric Strip': 'kpi-strip',
  'Studio · Live Execution Checklist': 'execution-checklist',
  'Studio · Research Sources Card': 'research-sources',
  // Charts (19)
  'Studio · Goal Rings Widget': 'goal-rings',
  'Studio · Velocity Area Chart': 'velocity-area',
  'Studio · Ranked Bar List': 'ranked-bars',
  'Studio · Revenue Combo Chart': 'revenue-combo',
  'Studio · Activity Matrix Heatmap': 'activity-heatmap',
  'Studio · Payouts Bar Chart': 'payouts-bars',
  'Studio · Conversion Funnel': 'conversion-funnel',
  'Studio · Hourly Load Heatmap': 'hourly-heatmap',
  'Studio · Growth Line Chart': 'growth-line',
  'Studio · Peak Days Calendar': 'peak-days-calendar',
  'Studio · Orders Volume Chart': 'orders-volume',
  'Studio · Benchmark Radar Chart': 'benchmark-radar',
  'Studio · Radial Quota Gauge': 'radial-gauge',
  'Studio · Gross vs Net Revenue': 'gross-net-revenue',
  'Studio · Cash-Flow Sankey': 'cashflow-sankey',
  'Studio · Latency Scatter Plot': 'latency-scatter',
  'Studio · Health Score Gauge': 'health-gauge',
  'Studio · Pipeline Stage Bars': 'pipeline-bars',
  'Studio · Weekly Activity Bars': 'weekly-activity'
}

export function isStudioComponentKind(value: string | undefined): value is StudioComponentKind {
  return typeof value === 'string' && STUDIO_KIND_SET.has(value)
}

export function isStudioBlockKind(value: StudioComponentKind): value is StudioBlockKind {
  return STUDIO_BLOCK_SET.has(value)
}

export function isStudioChartKind(value: StudioComponentKind): value is StudioChartKind {
  return STUDIO_CHART_SET.has(value)
}

export function resolveStudioComponent(item: {
  studioComponent?: string
  name?: string
}): StudioComponentKind | undefined {
  if (isStudioComponentKind(item.studioComponent)) {
    return item.studioComponent
  }
  if (item.name) {
    const normalizedName = item.name.replace(/\s+copy$/i, '')
    if (normalizedName in STUDIO_NAME_TO_KIND) {
      return STUDIO_NAME_TO_KIND[normalizedName]
    }
  }
  return undefined
}
