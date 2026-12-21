import { useEffect, useState } from 'react'
import { AlertDialog } from '@astryxdesign/core/AlertDialog'
import { Avatar } from '@astryxdesign/core/Avatar'
import { Badge, type BadgeVariant } from '@astryxdesign/core/Badge'
import { Banner, type BannerStatus } from '@astryxdesign/core/Banner'
import { Breadcrumbs, BreadcrumbItem } from '@astryxdesign/core/Breadcrumbs'
import { Button } from '@astryxdesign/core/Button'
import { ButtonGroup } from '@astryxdesign/core/ButtonGroup'
import { Card } from '@astryxdesign/core/Card'
import { Switch } from '@astryxdesign/core/Switch'
import { Tab, TabList } from '@astryxdesign/core/TabList'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { TopNav, TopNavHeading, TopNavItem } from '@astryxdesign/core/TopNav'
import type { CanvasElement } from '../../../shared/schema'

type AstryxElementRendererProps = {
  element: CanvasElement
  interactive?: boolean
  onClick?: () => void
}

export const SUPPORTED_ASTRYX_COMPONENTS = [
  'Button',
  'ButtonGroup',
  'Badge',
  'Banner',
  'Card',
  'AlertDialog',
  'TextInput',
  'Switch',
  'Avatar',
  'Tabs',
  'Breadcrumbs',
  'TopNav',
  'Text'
] as const

const VALID_BADGE_VARIANTS = new Set<string>([
  'neutral',
  'info',
  'success',
  'warning',
  'error',
  'blue',
  'cyan',
  'green',
  'orange',
  'pink',
  'purple',
  'red',
  'teal',
  'yellow'
])

const VALID_BANNER_STATUSES = new Set<string>(['info', 'warning', 'error', 'success'])

function splitListLabels(raw: string, fallback: string[]): string[] {
  const parts = raw
    .split(/[·|,/›>]+/)
    .map((part) => part.trim())
    .filter(Boolean)
  return parts.length > 0 ? parts : fallback
}

export function AstryxElementRenderer({ element, interactive = false, onClick }: AstryxElementRendererProps) {
  const comp = element.astryxComponent
  const [inputValue, setInputValue] = useState('')
  const [switchChecked, setSwitchChecked] = useState(true)
  const [selectedTab, setSelectedTab] = useState('0')

  useEffect(() => {
    setInputValue('')
    setSwitchChecked(true)
    setSelectedTab('0')
  }, [element.id])

  const wrapperStyle = interactive
    ? ({ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' } as const)
    : ({ pointerEvents: 'none', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' } as const)

  if (comp === 'Button') {
    const variant = element.astryxVariant === 'secondary' ? 'secondary' : 'primary'
    return (
      <div style={wrapperStyle}>
        <Button
          label={element.text || element.name}
          variant={variant}
          size="md"
          onClick={interactive ? onClick : undefined}
        />
      </div>
    )
  }

  if (comp === 'ButtonGroup') {
    const labels = splitListLabels(element.text, ['Cancel', 'Save changes']).slice(0, 3)
    return (
      <div style={wrapperStyle} onClick={interactive ? onClick : undefined}>
        <ButtonGroup label={element.name}>
          {labels.map((label, idx) => (
            <Button
              key={`${label}-${idx}`}
              label={label}
              variant={idx === labels.length - 1 ? 'primary' : 'secondary'}
              size="md"
              onClick={interactive ? onClick : undefined}
            />
          ))}
        </ButtonGroup>
      </div>
    )
  }

  if (comp === 'Badge') {
    const variant = (
      element.astryxVariant && VALID_BADGE_VARIANTS.has(element.astryxVariant)
        ? element.astryxVariant
        : 'neutral'
    ) as BadgeVariant
    return (
      <div style={wrapperStyle} onClick={interactive ? onClick : undefined}>
        <Badge label={element.text || element.name} variant={variant} />
      </div>
    )
  }

  if (comp === 'Banner') {
    const status = (
      element.astryxVariant && VALID_BANNER_STATUSES.has(element.astryxVariant)
        ? element.astryxVariant
        : 'info'
    ) as BannerStatus
    return (
      <div style={wrapperStyle} onClick={interactive ? onClick : undefined}>
        <Banner status={status} title={element.text || element.name} />
      </div>
    )
  }

  if (comp === 'Card' || comp === 'ClickableCard') {
    return (
      <div style={wrapperStyle} onClick={interactive ? onClick : undefined}>
        <Card width="100%" height="100%">
          {element.text ? <Text>{element.text}</Text> : null}
        </Card>
      </div>
    )
  }

  if (comp === 'AlertDialog') {
    return (
      <div style={wrapperStyle}>
        <AlertDialog
          isOpen
          isInline
          onOpenChange={() => undefined}
          onAction={() => undefined}
          title={element.text || element.name}
          description="Confirm this action to continue."
          actionLabel="Confirm"
          cancelLabel="Cancel"
        />
      </div>
    )
  }

  if (comp === 'TextInput' || comp === 'SearchInput') {
    return (
      <div style={wrapperStyle}>
        <TextInput
          label={element.name}
          isLabelHidden
          value={inputValue}
          placeholder={element.text || element.name}
          onChange={(nextVal) => {
            if (interactive) setInputValue(nextVal)
          }}
        />
      </div>
    )
  }

  if (comp === 'Switch') {
    return (
      <div style={wrapperStyle}>
        <Switch
          label={element.text || element.name}
          value={switchChecked}
          onChange={(checked) => {
            if (interactive) setSwitchChecked(checked)
          }}
        />
      </div>
    )
  }

  if (comp === 'Avatar') {
    return (
      <div style={wrapperStyle} onClick={interactive ? onClick : undefined}>
        <Avatar name={element.text || element.name} />
      </div>
    )
  }

  if (comp === 'Tabs') {
    const tabs = splitListLabels(element.text, ['Overview', 'Activity', 'Settings']).slice(0, 5)
    return (
      <div style={wrapperStyle}>
        <TabList
          value={selectedTab}
          onChange={(nextVal) => {
            if (interactive) setSelectedTab(nextVal)
          }}
        >
          {tabs.map((label, idx) => (
            <Tab key={`${label}-${idx}`} value={String(idx)} label={label} />
          ))}
        </TabList>
      </div>
    )
  }

  if (comp === 'Breadcrumbs') {
    const crumbs = splitListLabels(element.text, ['Workspace', 'Projects', element.name]).slice(0, 5)
    return (
      <div style={wrapperStyle} onClick={interactive ? onClick : undefined}>
        <Breadcrumbs>
          {crumbs.map((label, idx) => (
            <BreadcrumbItem key={`${label}-${idx}`} isCurrent={idx === crumbs.length - 1}>
              {label}
            </BreadcrumbItem>
          ))}
        </Breadcrumbs>
      </div>
    )
  }

  if (comp === 'TopNav') {
    const items = splitListLabels(element.text, ['Overview', 'Components']).slice(0, 3)
    return (
      <div style={wrapperStyle} onClick={interactive ? onClick : undefined}>
        <TopNav
          heading={<TopNavHeading>{element.name}</TopNavHeading>}
          startContent={
            <>
              {items.map((label, idx) => (
                <TopNavItem key={`${label}-${idx}`} label={label} isSelected={idx === 0} />
              ))}
            </>
          }
        />
      </div>
    )
  }

  if (comp === 'Text') {
    return (
      <div style={wrapperStyle} onClick={interactive ? onClick : undefined}>
        <Text>{element.text || element.name}</Text>
      </div>
    )
  }

  return null
}
