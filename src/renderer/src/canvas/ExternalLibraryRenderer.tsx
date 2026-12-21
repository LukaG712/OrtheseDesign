import { useState, type CSSProperties, type ReactNode } from 'react'
import {
  Accordion as BaseAccordion,
  Checkbox as BaseCheckbox,
  Meter as BaseMeter,
  NumberField as BaseNumberField,
  Progress as BaseProgress,
  Slider as BaseSlider,
  Switch as BaseSwitch,
  Tabs as BaseTabs
} from '@base-ui/react'
import NumberFlow from '@number-flow/react'
import * as RadixAccordion from '@radix-ui/react-accordion'
import * as RadixAvatar from '@radix-ui/react-avatar'
import * as RadixCheckbox from '@radix-ui/react-checkbox'
import * as RadixProgress from '@radix-ui/react-progress'
import * as RadixRadioGroup from '@radix-ui/react-radio-group'
import * as RadixSlider from '@radix-ui/react-slider'
import * as RadixSwitch from '@radix-ui/react-switch'
import * as RadixTabs from '@radix-ui/react-tabs'
import * as RadixToggleGroup from '@radix-ui/react-toggle-group'
import { Command } from 'cmdk'
import { Check, ChevronDown, Sparkles, Terminal } from 'lucide-react'
import { Toaster, toast } from 'sonner'
import { Drawer as VaulDrawer } from 'vaul'

// Genuine upstream Beautiful UI primitives (MIT submodule: vendor/beautiful-ui)
import ApprovalCard from '@beautiful-ui/components/primitives/ApprovalCard'
import ChatComposer from '@beautiful-ui/components/primitives/ChatComposer'
import CodeBlock from '@beautiful-ui/components/primitives/CodeBlock'
import ContextCards from '@beautiful-ui/components/primitives/ContextCards'
import DiffTable from '@beautiful-ui/components/primitives/DiffTable'
import FilterTable from '@beautiful-ui/components/primitives/FilterTable'
import FineTuneCard from '@beautiful-ui/components/primitives/FineTuneCard'
import Flowchart from '@beautiful-ui/components/primitives/Flowchart'
import InsightCards from '@beautiful-ui/components/primitives/InsightCards'
import LoadingState from '@beautiful-ui/components/primitives/LoadingState'
import PromptBar from '@beautiful-ui/components/primitives/PromptBar'
import RecommendationCard from '@beautiful-ui/components/primitives/RecommendationCard'
import RecordsTable from '@beautiful-ui/components/primitives/RecordsTable'
import SearchList from '@beautiful-ui/components/primitives/SearchList'
import SelectionActions from '@beautiful-ui/components/primitives/SelectionActions'
import StreamingText from '@beautiful-ui/components/primitives/StreamingText'
import TaskRows from '@beautiful-ui/components/primitives/TaskRows'
import ThinkingState from '@beautiful-ui/components/primitives/ThinkingState'
import ToolChips from '@beautiful-ui/components/primitives/ToolChips'

// Genuine upstream shadcn/ui & Magic UI registry components (installed via npx shadcn add)
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/upstream/shadcn/accordion'
import { Alert, AlertDescription, AlertTitle } from '@/upstream/shadcn/alert'
import { AnimatedShinyText } from '@/upstream/shadcn/animated-shiny-text'
import { Badge } from '@/upstream/shadcn/badge'
import { BorderBeam } from '@/upstream/shadcn/border-beam'
import { Button as ShadcnButton } from '@/upstream/shadcn/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/upstream/shadcn/card'
import { Input as ShadcnInput } from '@/upstream/shadcn/input'
import { MagicCard } from '@/upstream/shadcn/magic-card'
import { Marquee } from '@/upstream/shadcn/marquee'
import { Meteors } from '@/upstream/shadcn/meteors'
import { Progress as ShadcnProgress } from '@/upstream/shadcn/progress'
import { Ripple } from '@/upstream/shadcn/ripple'
import { ShimmerButton } from '@/upstream/shadcn/shimmer-button'
import { Slider as ShadcnSlider } from '@/upstream/shadcn/slider'
import { Switch as ShadcnSwitch } from '@/upstream/shadcn/switch'
import { Tabs as ShadcnTabs, TabsContent, TabsList, TabsTrigger } from '@/upstream/shadcn/tabs'

export type ExternalRenderableItem = {
  name: string
  text?: string
  width: number
  height: number
  externalLibrary?: string
  externalComponent?: string
  externalVariant?: string
}

type ExternalLibraryRendererProps = {
  item: ExternalRenderableItem
  interactive?: boolean
  preview?: boolean
  onClick?: () => void
}

function firstLine(text: string | undefined, fallback: string): string {
  const clean = (text ?? '').split('\n')[0]?.trim()
  return clean || fallback
}

export function isExternalLibraryItem(item: {
  externalLibrary?: string
  externalComponent?: string
}): boolean {
  return Boolean(item.externalLibrary && item.externalComponent)
}

function NumberFlowDemo({ label, currency }: { label: string; currency?: boolean }) {
  const [val, setVal] = useState(currency ? 48290 : 12840)
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3 text-zinc-900 shadow-xs dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100">
      <div className="flex flex-col">
        <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{label}</span>
        <span className="text-2xl font-semibold tracking-tight tabular-nums">
          <NumberFlow
            value={val}
            format={currency ? { style: 'currency', currency: 'USD', maximumFractionDigits: 0 } : undefined}
          />
        </span>
      </div>
      <button
        type="button"
        onClick={() => setVal((n) => n + (currency ? 1250 : 347))}
        className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
      >
        + Step
      </button>
    </div>
  )
}

function CmdkDemo({ placeholder }: { placeholder: string }) {
  return (
    <Command
      label="Command Menu"
      className="w-full overflow-hidden rounded-xl border border-zinc-200 bg-white text-zinc-900 shadow-sm dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100"
    >
      <div className="border-b border-zinc-200 px-3 py-2 dark:border-white/10">
        <Command.Input
          placeholder={placeholder}
          className="w-full bg-transparent text-xs text-zinc-900 outline-none placeholder:text-zinc-400 dark:text-zinc-100"
        />
      </div>
      <Command.List className="max-h-[150px] overflow-auto p-1.5 text-xs">
        <Command.Empty className="px-2 py-3 text-center text-zinc-500">No matching command.</Command.Empty>
        <Command.Group heading="Canvas & Code" className="text-[11px] font-medium text-zinc-400">
          <Command.Item className="mt-1 flex cursor-pointer items-center justify-between rounded-md px-2 py-1.5 text-xs text-zinc-800 aria-selected:bg-zinc-100 dark:text-zinc-200 dark:aria-selected:bg-zinc-800">
            <span>Export React + Tailwind</span>
            <kbd className="font-mono text-[10px] text-zinc-400">⌘E</kbd>
          </Command.Item>
          <Command.Item className="flex cursor-pointer items-center justify-between rounded-md px-2 py-1.5 text-xs text-zinc-800 aria-selected:bg-zinc-100 dark:text-zinc-200 dark:aria-selected:bg-zinc-800">
            <span>Open AI Frame Generator</span>
            <kbd className="font-mono text-[10px] text-zinc-400">⌘J</kbd>
          </Command.Item>
          <Command.Item className="flex cursor-pointer items-center justify-between rounded-md px-2 py-1.5 text-xs text-zinc-800 aria-selected:bg-zinc-100 dark:text-zinc-200 dark:aria-selected:bg-zinc-800">
            <span>Install Registry Component</span>
            <kbd className="font-mono text-[10px] text-zinc-400">⌘K</kbd>
          </Command.Item>
        </Command.Group>
      </Command.List>
    </Command>
  )
}

function SonnerDemo({ label, interactive }: { label: string; interactive: boolean }) {
  return (
    <div className="relative flex w-full items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3 shadow-xs dark:border-white/10 dark:bg-zinc-900">
      {interactive && <Toaster position="bottom-right" />}
      <div className="flex flex-col">
        <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">Sonner Toast</span>
        <span className="text-[11px] text-zinc-500 dark:text-zinc-400">Spring-stacked notifications</span>
      </div>
      <button
        type="button"
        onClick={() => toast.success(label, { description: 'Synced with local React + Tailwind project.' })}
        className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
      >
        Trigger Toast
      </button>
    </div>
  )
}

function VaulDemo({ label }: { label: string }) {
  return (
    <VaulDrawer.Root>
      <div className="flex w-full items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3 shadow-xs dark:border-white/10 dark:bg-zinc-900">
        <div className="flex flex-col">
          <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">Vaul Gesture Drawer</span>
          <span className="text-[11px] text-zinc-500 dark:text-zinc-400">Drag-to-dismiss bottom sheet</span>
        </div>
        <VaulDrawer.Trigger asChild>
          <button
            type="button"
            className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-900 hover:bg-zinc-100 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-100"
          >
            {label}
          </button>
        </VaulDrawer.Trigger>
      </div>
      <VaulDrawer.Portal>
        <VaulDrawer.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <VaulDrawer.Content className="fixed inset-x-0 bottom-0 z-50 mt-24 flex flex-col rounded-t-2xl border-t border-zinc-200 bg-white p-6 text-zinc-900 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100">
          <div className="mx-auto mb-4 h-1.5 w-12 shrink-0 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          <VaulDrawer.Title className="text-base font-semibold">Vaul Bottom Sheet</VaulDrawer.Title>
          <VaulDrawer.Description className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Powered directly by the upstream vaul package by Emil Kowalski.
          </VaulDrawer.Description>
        </VaulDrawer.Content>
      </VaulDrawer.Portal>
    </VaulDrawer.Root>
  )
}

function renderBaseUi(comp: string, item: ExternalRenderableItem): ReactNode {
  switch (comp) {
    case 'switch':
      return (
        <label className="inline-flex items-center gap-2.5 text-xs font-medium text-zinc-900 dark:text-zinc-100">
          <BaseSwitch.Root
            defaultChecked
            className="flex h-6 w-10 cursor-pointer items-center rounded-full bg-zinc-300 p-0.5 transition-colors data-[checked]:bg-blue-600 dark:bg-zinc-700"
          >
            <BaseSwitch.Thumb className="size-5 rounded-full bg-white shadow-sm transition-transform data-[checked]:translate-x-4" />
          </BaseSwitch.Root>
          <span>{firstLine(item.text, 'Base UI Switch')}</span>
        </label>
      )
    case 'slider':
      return (
        <div className="w-full px-2">
          <BaseSlider.Root defaultValue={64}>
            <BaseSlider.Control className="flex w-full touch-none items-center py-3 select-none">
              <BaseSlider.Track className="h-1.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800">
                <BaseSlider.Indicator className="rounded-full bg-blue-600" />
                <BaseSlider.Thumb className="size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-blue-600 bg-white shadow-sm" />
              </BaseSlider.Track>
            </BaseSlider.Control>
          </BaseSlider.Root>
        </div>
      )
    case 'tabs':
      return (
        <BaseTabs.Root defaultValue="overview" className="w-full rounded-xl border border-zinc-200 bg-white p-2.5 dark:border-white/10 dark:bg-zinc-900">
          <BaseTabs.List className="flex gap-1 rounded-lg bg-zinc-100 p-1 dark:bg-zinc-800">
            <BaseTabs.Tab value="overview" className="flex-1 rounded-md px-2.5 py-1 text-xs font-medium text-zinc-600 data-[selected]:bg-white data-[selected]:text-zinc-900 data-[selected]:shadow-xs dark:text-zinc-400 dark:data-[selected]:bg-zinc-900 dark:data-[selected]:text-zinc-100">
              Overview
            </BaseTabs.Tab>
            <BaseTabs.Tab value="tokens" className="flex-1 rounded-md px-2.5 py-1 text-xs font-medium text-zinc-600 data-[selected]:bg-white data-[selected]:text-zinc-900 data-[selected]:shadow-xs dark:text-zinc-400 dark:data-[selected]:bg-zinc-900 dark:data-[selected]:text-zinc-100">
              Tokens
            </BaseTabs.Tab>
            <BaseTabs.Tab value="code" className="flex-1 rounded-md px-2.5 py-1 text-xs font-medium text-zinc-600 data-[selected]:bg-white data-[selected]:text-zinc-900 data-[selected]:shadow-xs dark:text-zinc-400 dark:data-[selected]:bg-zinc-900 dark:data-[selected]:text-zinc-100">
              Export
            </BaseTabs.Tab>
          </BaseTabs.List>
          <BaseTabs.Panel value="overview" className="px-2 pt-2.5 pb-1 text-xs text-zinc-600 dark:text-zinc-400">
            Accessible headless tabs powered by @base-ui/react.
          </BaseTabs.Panel>
          <BaseTabs.Panel value="tokens" className="px-2 pt-2.5 pb-1 text-xs text-zinc-600 dark:text-zinc-400">
            Zero runtime styles — bring your own CSS or Tailwind.
          </BaseTabs.Panel>
          <BaseTabs.Panel value="code" className="px-2 pt-2.5 pb-1 text-xs text-zinc-600 dark:text-zinc-400">
            Clean compound primitives for design systems.
          </BaseTabs.Panel>
        </BaseTabs.Root>
      )
    case 'accordion':
      return (
        <BaseAccordion.Root defaultValue={['item-1']} className="w-full divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white px-3 dark:divide-white/10 dark:border-white/10 dark:bg-zinc-900">
          <BaseAccordion.Item value="item-1">
            <BaseAccordion.Header>
              <BaseAccordion.Trigger className="flex w-full items-center justify-between py-2.5 text-left text-xs font-medium text-zinc-900 dark:text-zinc-100">
                <span>Unstyled accessible primitives</span>
                <ChevronDown className="size-3.5 text-zinc-400" />
              </BaseAccordion.Trigger>
            </BaseAccordion.Header>
            <BaseAccordion.Panel className="pb-2.5 text-xs text-zinc-500 dark:text-zinc-400">
              Rendered directly from @base-ui/react Accordion.
            </BaseAccordion.Panel>
          </BaseAccordion.Item>
        </BaseAccordion.Root>
      )
    case 'progress':
      return (
        <BaseProgress.Root value={72} className="w-full space-y-1.5">
          <div className="flex justify-between text-xs font-medium text-zinc-700 dark:text-zinc-300">
            <span>{firstLine(item.text, 'Build progress')}</span>
            <span>72%</span>
          </div>
          <BaseProgress.Track className="h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
            <BaseProgress.Indicator className="block h-full bg-blue-600 transition-all" />
          </BaseProgress.Track>
        </BaseProgress.Root>
      )
    case 'checkbox':
      return (
        <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-900 dark:text-zinc-100">
          <BaseCheckbox.Root
            defaultChecked
            className="flex size-4.5 items-center justify-center rounded border border-zinc-300 bg-white data-[checked]:border-blue-600 data-[checked]:bg-blue-600 data-[checked]:text-white dark:border-white/20 dark:bg-zinc-900"
          >
            <BaseCheckbox.Indicator className="flex items-center justify-center">
              <Check className="size-3" />
            </BaseCheckbox.Indicator>
          </BaseCheckbox.Root>
          <span>{firstLine(item.text, 'Accept accessibility spec')}</span>
        </label>
      )
    case 'number-field':
      return (
        <BaseNumberField.Root defaultValue={24} className="flex flex-col gap-1">
          <BaseNumberField.Group className="inline-flex items-center overflow-hidden rounded-lg border border-zinc-200 bg-white text-xs dark:border-white/10 dark:bg-zinc-900">
            <BaseNumberField.Decrement className="px-2.5 py-1.5 text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800">
              −
            </BaseNumberField.Decrement>
            <BaseNumberField.Input className="w-16 bg-transparent py-1.5 text-center text-xs font-medium text-zinc-900 outline-none tabular-nums dark:text-zinc-100" />
            <BaseNumberField.Increment className="px-2.5 py-1.5 text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800">
              +
            </BaseNumberField.Increment>
          </BaseNumberField.Group>
        </BaseNumberField.Root>
      )
    case 'meter':
      return (
        <BaseMeter.Root value={68} className="w-full space-y-1.5">
          <div className="flex justify-between text-xs font-medium text-zinc-700 dark:text-zinc-300">
            <span>Context window</span>
            <span>68%</span>
          </div>
          <BaseMeter.Track className="h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
            <BaseMeter.Indicator className="block h-full bg-amber-500" />
          </BaseMeter.Track>
        </BaseMeter.Root>
      )
    default:
      return null
  }
}

function renderRadixUi(comp: string, item: ExternalRenderableItem): ReactNode {
  switch (comp) {
    case 'switch':
      return (
        <label className="inline-flex items-center gap-2.5 text-xs font-medium text-zinc-900 dark:text-zinc-100">
          <RadixSwitch.Root
            defaultChecked
            className="relative h-6 w-10 cursor-pointer rounded-full bg-zinc-300 outline-none data-[state=checked]:bg-sky-500 dark:bg-zinc-700"
          >
            <RadixSwitch.Thumb className="block size-5 translate-x-0.5 rounded-full bg-white shadow-sm transition-transform data-[state=checked]:translate-x-[18px]" />
          </RadixSwitch.Root>
          <span>{firstLine(item.text, 'Radix Switch')}</span>
        </label>
      )
    case 'slider':
      return (
        <RadixSlider.Root defaultValue={[58]} max={100} step={1} className="relative flex h-5 w-full touch-none items-center select-none">
          <RadixSlider.Track className="relative h-1.5 grow rounded-full bg-zinc-200 dark:bg-zinc-800">
            <RadixSlider.Range className="absolute h-full rounded-full bg-sky-500" />
          </RadixSlider.Track>
          <RadixSlider.Thumb className="block size-4 rounded-full border-2 border-sky-500 bg-white shadow-sm outline-none" aria-label="Value" />
        </RadixSlider.Root>
      )
    case 'tabs':
      return (
        <RadixTabs.Root defaultValue="tab1" className="w-full rounded-xl border border-zinc-200 bg-white p-2.5 dark:border-white/10 dark:bg-zinc-900">
          <RadixTabs.List className="flex gap-1 rounded-lg bg-zinc-100 p-1 dark:bg-zinc-800" aria-label="Radix tabs">
            <RadixTabs.Trigger value="tab1" className="flex-1 rounded-md px-2.5 py-1 text-xs font-medium text-zinc-600 data-[state=active]:bg-white data-[state=active]:text-zinc-900 data-[state=active]:shadow-xs dark:text-zinc-400 dark:data-[state=active]:bg-zinc-900 dark:data-[state=active]:text-zinc-100">
              Account
            </RadixTabs.Trigger>
            <RadixTabs.Trigger value="tab2" className="flex-1 rounded-md px-2.5 py-1 text-xs font-medium text-zinc-600 data-[state=active]:bg-white data-[state=active]:text-zinc-900 data-[state=active]:shadow-xs dark:text-zinc-400 dark:data-[state=active]:bg-zinc-900 dark:data-[state=active]:text-zinc-100">
              Security
            </RadixTabs.Trigger>
          </RadixTabs.List>
          <RadixTabs.Content value="tab1" className="px-2 pt-2.5 pb-1 text-xs text-zinc-600 dark:text-zinc-400">
            WAI-ARIA compliant tabs via @radix-ui/react-tabs.
          </RadixTabs.Content>
          <RadixTabs.Content value="tab2" className="px-2 pt-2.5 pb-1 text-xs text-zinc-600 dark:text-zinc-400">
            Full keyboard roving tabindex & focus management.
          </RadixTabs.Content>
        </RadixTabs.Root>
      )
    case 'accordion':
      return (
        <RadixAccordion.Root type="single" defaultValue="item-1" collapsible className="w-full rounded-xl border border-zinc-200 bg-white px-3 dark:border-white/10 dark:bg-zinc-900">
          <RadixAccordion.Item value="item-1">
            <RadixAccordion.Header>
              <RadixAccordion.Trigger className="flex w-full items-center justify-between py-2.5 text-xs font-medium text-zinc-900 dark:text-zinc-100">
                <span>Is Radix UI unstyled?</span>
                <ChevronDown className="size-3.5 text-zinc-400" />
              </RadixAccordion.Trigger>
            </RadixAccordion.Header>
            <RadixAccordion.Content className="pb-2.5 text-xs text-zinc-500 dark:text-zinc-400">
              Yes — zero opinionated styles, full WAI-ARIA behavior.
            </RadixAccordion.Content>
          </RadixAccordion.Item>
        </RadixAccordion.Root>
      )
    case 'progress':
      return (
        <div className="w-full space-y-1.5">
          <div className="flex justify-between text-xs font-medium text-zinc-700 dark:text-zinc-300">
            <span>{firstLine(item.text, 'Syncing tokens')}</span>
            <span>66%</span>
          </div>
          <RadixProgress.Root value={66} className="relative h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
            <RadixProgress.Indicator className="h-full w-2/3 bg-sky-500 transition-transform" />
          </RadixProgress.Root>
        </div>
      )
    case 'checkbox':
      return (
        <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-900 dark:text-zinc-100">
          <RadixCheckbox.Root
            defaultChecked
            className="flex size-4.5 items-center justify-center rounded border border-zinc-300 bg-white data-[state=checked]:border-sky-500 data-[state=checked]:bg-sky-500 data-[state=checked]:text-white dark:border-white/20 dark:bg-zinc-900"
          >
            <RadixCheckbox.Indicator>
              <Check className="size-3" />
            </RadixCheckbox.Indicator>
          </RadixCheckbox.Root>
          <span>{firstLine(item.text, 'Enable keyboard navigation')}</span>
        </label>
      )
    case 'avatar':
      return (
        <div className="flex items-center gap-2.5">
          <RadixAvatar.Root className="inline-flex size-10 items-center justify-center overflow-hidden rounded-full bg-sky-500/15 text-xs font-semibold text-sky-500 ring-1 ring-sky-500/30">
            <RadixAvatar.Fallback>RX</RadixAvatar.Fallback>
          </RadixAvatar.Root>
          <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200">{firstLine(item.text, 'Radix Avatar')}</span>
        </div>
      )
    case 'radio-group':
      return (
        <RadixRadioGroup.Root defaultValue="comfortable" className="flex flex-col gap-2 text-xs text-zinc-800 dark:text-zinc-200" aria-label="View density">
          {['default', 'comfortable', 'compact'].map((v) => (
            <label key={v} className="inline-flex items-center gap-2 capitalize">
              <RadixRadioGroup.Item value={v} className="size-4 rounded-full border border-zinc-300 bg-white dark:border-white/20 dark:bg-zinc-900">
                <RadixRadioGroup.Indicator className="flex h-full w-full items-center justify-center after:block after:size-2 after:rounded-full after:bg-sky-500" />
              </RadixRadioGroup.Item>
              <span>{v}</span>
            </label>
          ))}
        </RadixRadioGroup.Root>
      )
    case 'toggle-group':
      return (
        <RadixToggleGroup.Root type="single" defaultValue="center" className="inline-flex rounded-lg border border-zinc-200 bg-white p-0.5 dark:border-white/10 dark:bg-zinc-900" aria-label="Alignment">
          {['left', 'center', 'right'].map((v) => (
            <RadixToggleGroup.Item
              key={v}
              value={v}
              className="rounded-md px-3 py-1 text-xs font-medium capitalize text-zinc-600 data-[state=on]:bg-zinc-900 data-[state=on]:text-white dark:text-zinc-400 dark:data-[state=on]:bg-zinc-100 dark:data-[state=on]:text-zinc-900"
            >
              {v}
            </RadixToggleGroup.Item>
          ))}
        </RadixToggleGroup.Root>
      )
    default:
      return null
  }
}

function renderShadcnUi(comp: string, item: ExternalRenderableItem, onClick?: () => void): ReactNode {
  const variant = item.externalVariant
  switch (comp) {
    case 'button':
      return (
        <ShadcnButton
          variant={(variant as 'default' | 'secondary' | 'outline' | 'destructive' | 'ghost') || 'default'}
          onClick={onClick}
        >
          {firstLine(item.text, 'Continue')}
        </ShadcnButton>
      )
    case 'badge':
      return (
        <Badge variant={(variant as 'default' | 'secondary' | 'outline' | 'destructive') || 'default'}>
          {firstLine(item.text, 'shadcn/ui v4')}
        </Badge>
      )
    case 'card':
      return (
        <Card className="w-full">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">{firstLine(item.text, 'Deploy Workspace')}</CardTitle>
            <CardDescription className="text-xs">Official shadcn/ui Card primitive</CardDescription>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Installed directly from ui.shadcn.com registry.
          </CardContent>
        </Card>
      )
    case 'input':
      return <ShadcnInput placeholder={firstLine(item.text, 'you@company.com')} />
    case 'switch':
      return (
        <label className="inline-flex items-center gap-2.5 text-xs font-medium text-foreground">
          <ShadcnSwitch defaultChecked />
          <span>{firstLine(item.text, 'Airplane Mode')}</span>
        </label>
      )
    case 'tabs':
      return (
        <ShadcnTabs defaultValue="preview" className="w-full">
          <TabsList className="w-full">
            <TabsTrigger value="preview" className="flex-1 text-xs">Preview</TabsTrigger>
            <TabsTrigger value="code" className="flex-1 text-xs">Code</TabsTrigger>
          </TabsList>
          <TabsContent value="preview" className="pt-2 text-xs text-muted-foreground">
            Genuine shadcn/ui Tabs component.
          </TabsContent>
          <TabsContent value="code" className="pt-2 text-xs font-mono text-muted-foreground">
            npx shadcn@latest add tabs
          </TabsContent>
        </ShadcnTabs>
      )
    case 'accordion':
      return (
        <Accordion type="single" collapsible defaultValue="item-1" className="w-full px-1">
          <AccordionItem value="item-1">
            <AccordionTrigger className="py-2.5 text-xs">Own your component code</AccordionTrigger>
            <AccordionContent className="text-xs text-muted-foreground">
              Installed straight into your repository via official shadcn CLI.
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      )
    case 'alert':
      return (
        <Alert className="w-full">
          <Terminal className="size-4" />
          <AlertTitle className="text-xs">{firstLine(item.text, 'Heads up!')}</AlertTitle>
          <AlertDescription className="text-xs">
            Add components directly using the shadcn CLI.
          </AlertDescription>
        </Alert>
      )
    case 'progress':
      return <ShadcnProgress value={68} className="w-full" />
    case 'slider':
      return <ShadcnSlider defaultValue={[55]} max={100} step={1} className="w-full" />
    default:
      return null
  }
}

function renderMagicUi(comp: string, item: ExternalRenderableItem, onClick?: () => void): ReactNode {
  switch (comp) {
    case 'shimmer-button':
      return (
        <ShimmerButton className="shadow-xl" onClick={onClick}>
          <span className="text-center text-xs font-medium tracking-tight text-white">
            {firstLine(item.text, 'Shimmer Action')}
          </span>
        </ShimmerButton>
      )
    case 'magic-card':
      return (
        <MagicCard className="flex h-full w-full flex-col justify-center rounded-xl p-5">
          <div className="text-sm font-semibold text-foreground">{firstLine(item.text, 'Magic Spotlight Card')}</div>
          <p className="mt-1 text-xs text-muted-foreground">Pointer-tracking radial gradient surface from Magic UI.</p>
        </MagicCard>
      )
    case 'border-beam':
      return (
        <div className="relative flex h-28 w-full flex-col items-center justify-center overflow-hidden rounded-xl border border-zinc-200 bg-white px-4 dark:border-white/10 dark:bg-zinc-900">
          <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            {firstLine(item.text, 'Animated Border Beam')}
          </span>
          <span className="mt-0.5 text-[11px] text-zinc-500">magicuidesign/magicui</span>
          <BorderBeam size={110} duration={8} />
        </div>
      )
    case 'marquee':
      return (
        <div className="relative flex w-full overflow-hidden rounded-xl border border-zinc-200 bg-white py-3 dark:border-white/10 dark:bg-zinc-900">
          <Marquee pauseOnHover className="[--duration:16s]">
            {['React 19', 'Tailwind v4', 'Motion', 'BoardUI', 'shadcn/ui', 'Base UI'].map((tag) => (
              <span
                key={tag}
                className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-800 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-200"
              >
                {tag}
              </span>
            ))}
          </Marquee>
        </div>
      )
    case 'animated-shiny-text':
      return (
        <div className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-50 px-3.5 py-1.5 dark:border-white/10 dark:bg-zinc-900">
          <AnimatedShinyText className="inline-flex items-center justify-center gap-1.5 text-xs font-medium">
            <Sparkles className="size-3.5" />
            <span>{firstLine(item.text, 'Introducing Magic UI Registry')}</span>
          </AnimatedShinyText>
        </div>
      )
    case 'ripple':
      return (
        <div className="relative flex h-36 w-full items-center justify-center overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-white/10 dark:bg-zinc-950">
          <span className="z-10 text-xs font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            {firstLine(item.text, 'Concentric Ripple')}
          </span>
          <Ripple mainCircleSize={72} numCircles={5} />
        </div>
      )
    case 'meteors':
      return (
        <div className="relative flex h-36 w-full flex-col items-center justify-center overflow-hidden rounded-xl border border-zinc-200 bg-zinc-950 px-4 text-white dark:border-white/10">
          <Meteors number={14} />
          <span className="z-10 text-xs font-semibold">{firstLine(item.text, 'Meteor Shower Card')}</span>
          <span className="z-10 mt-1 text-[11px] text-zinc-400">Upstream Magic UI Meteors</span>
        </div>
      )
    default:
      return null
  }
}

function renderBeautifulUi(comp: string): ReactNode {
  switch (comp) {
    case 'thinking-state':
      return <ThinkingState />
    case 'streaming-text':
      return <StreamingText />
    case 'approval-card':
      return <ApprovalCard />
    case 'tool-chips':
      return <ToolChips />
    case 'task-rows':
      return <TaskRows />
    case 'prompt-bar':
      return <PromptBar />
    case 'diff-table':
      return <DiffTable />
    case 'filter-table':
      return <FilterTable />
    case 'records-table':
      return <RecordsTable />
    case 'loading-state':
      return <LoadingState />
    case 'code-block':
      return <CodeBlock />
    case 'flowchart':
      return <Flowchart />
    case 'chat-composer':
      return <ChatComposer />
    case 'context-cards':
      return <ContextCards />
    case 'insight-cards':
      return <InsightCards />
    case 'fine-tune-card':
      return <FineTuneCard />
    case 'recommendation-card':
      return <RecommendationCard />
    case 'search-list':
      return <SearchList />
    case 'selection-actions':
      return <SelectionActions />
    default:
      return null
  }
}

export function ExternalLibraryRenderer({
  item,
  interactive = false,
  preview = false,
  onClick
}: ExternalLibraryRendererProps) {
  const lib = item.externalLibrary
  const comp = item.externalComponent
  if (!lib || !comp) return null

  let node: ReactNode = null
  if (lib === 'base-ui') {
    node = renderBaseUi(comp, item)
  } else if (lib === 'radix-ui') {
    node = renderRadixUi(comp, item)
  } else if (lib === 'shadcn-ui') {
    node = renderShadcnUi(comp, item, interactive ? onClick : undefined)
  } else if (lib === 'magic-ui') {
    node = renderMagicUi(comp, item, interactive ? onClick : undefined)
  } else if (lib === 'beautiful-ui') {
    node = renderBeautifulUi(comp)
  } else if (lib === 'cmdk') {
    node = <CmdkDemo placeholder={firstLine(item.text, 'Type a command or search…')} />
  } else if (lib === 'number-flow') {
    node = <NumberFlowDemo label={firstLine(item.text, 'Active Subscribers')} currency={comp === 'currency-ticker'} />
  } else if (lib === 'sonner') {
    node = <SonnerDemo label={firstLine(item.text, 'Changes deployed to production')} interactive={interactive} />
  } else if (lib === 'vaul') {
    node = <VaulDemo label={firstLine(item.text, 'Open Drawer')} />
  }

  if (!node) return null

  if (preview) {
    const isWide = item.width > 420 || lib === 'beautiful-ui'
    const scale = isWide ? Math.min(1, 270 / Math.max(item.width, 360)) : 1
    const scalerStyle: CSSProperties =
      scale < 0.96
        ? {
            width: Math.max(item.width, 360),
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
      <div className="sk-preview-scaler" style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12 }}>
        <div style={scalerStyle}>{node}</div>
      </div>
    )
  }

  return (
    <div
      className="external-lib-root"
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: interactive ? 'auto' : 'none',
        overflow: 'hidden'
      }}
    >
      <div style={{ width: '100%' }}>{node}</div>
    </div>
  )
}
