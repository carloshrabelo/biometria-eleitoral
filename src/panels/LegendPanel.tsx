import type { LegendLayer, LayerId, Totals } from '../domain/types'
import {
  CaretDownIcon,
  ChartPieSliceIcon,
  CirclesThreeIcon,
  CornersOutIcon,
  EyeIcon,
  EyeSlashIcon,
  FireIcon,
  PolygonIcon,
} from '@phosphor-icons/react'
import { type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { displayLabel, layerDisplays, layerNote, layerTitle } from '../domain/displays'
import type { LayerDisplay } from '../domain/types'
import { formatNumber } from '../lib/format'
import { DonutChart } from '../puniui/components/ui/chart/donut-chart'
import { Checkbox } from '../puniui/components/ui/checkbox'
import { Button, focusRing, IconButton } from '../puniui/components/ui/button'
import { cn } from '../puniui/lib/utils'
import { ButtonGroup } from '../puniui/components/ui/button-group'
import { Slider } from '../puniui/components/ui/slider'
import { Statistic } from '../puniui/components/ui/statistic'

type Props = {
  layers: LegendLayer[]
  onLayerChange: (id: LayerId, change: Partial<Pick<LegendLayer, 'visible' | 'opacity' | 'display' | 'kinds'>>) => void
  totals: Totals
  /** Fits the layer on the map (the button beside the opacity). */
  onFitLayer: (id: LayerId) => void
}

/** The icons of the Ocorrências displays: the zone's pie, the clustered points, the heat and the areas. */
const DISPLAY_ICON: Record<LayerDisplay, ReactNode> = {
  points: <ChartPieSliceIcon weight="bold" />,
  cluster: <CirclesThreeIcon weight="bold" />,
  heat: <FireIcon weight="bold" />,
  shape: <PolygonIcon weight="bold" />,
}

/**
 * Legend: the map's layers (toggle, opacity and the classes with their count) and the current level's totals. The
 * toggle and the opacity apply to the shapes of any level.
 */
export function LegendPanel({ layers, onLayerChange: update, totals, onFitLayer: onFrame }: Props) {
  const { t } = useTranslation('map')
  // The layers collapsed by the accordion button (they all start open).
  const [collapsed, setCollapsed] = useState<ReadonlySet<LayerId>>(new Set())
  // The display that was just left: its button keeps the text a moment, collapsing it, before turning into an icon
  // (with reduced motion, at once).
  const [leaving, setLeaving] = useState<{ layer: LayerId; display: LayerDisplay }>()
  const changeDisplay = (layer: LegendLayer, display: LayerDisplay) => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setLeaving(layer.display && !reduced ? { layer: layer.id, display: layer.display } : undefined)
    update(layer.id, { display })
  }
  const toggle = (id: LayerId) =>
    setCollapsed((current) => {
      const upcoming = new Set(current)
      if (!upcoming.delete(id)) upcoming.add(id)
      return upcoming
    })
  return (
    <div data-component="LegendPanel" className="flex flex-col gap-5">
      <ul className="m-0 flex list-none flex-col p-0">
        {layers.map((layer) => {
          const title = layerTitle(layer.id)
          const note = layerNote(layer.id)
          return (
            <li key={layer.id} data-part="layer" data-id={layer.id} data-active={layer.visible} className="flex flex-col">
              {/* Accordion: the layer toggle on the left and the expand button on the right, disabled (and closed) while
                the layer is off. */}
              <div data-part="layer-header" className="flex items-center gap-2">
                <Checkbox
                  label={title}
                  checked={layer.visible}
                  onChange={(visible) => update(layer.id, { visible })}
                  className="min-w-0 flex-1"
                />
                <IconButton
                  size="small"
                  variant="ghost"
                  label={t(layer.visible && !collapsed.has(layer.id) ? 'legend.collapse' : 'legend.expand', { layer: title })}
                  aria-expanded={layer.visible && !collapsed.has(layer.id)}
                  aria-controls={`layer-${layer.id}`}
                  disabled={!layer.visible}
                  onClick={() => toggle(layer.id)}
                  icon={
                    <CaretDownIcon
                      weight="bold"
                      className={`transition-transform motion-reduce:transition-none ${layer.visible && !collapsed.has(layer.id) ? 'rotate-180' : ''}`}
                    />
                  }
                />
              </div>
              {/* The height slides from 0 to the content's (grid from 0fr to 1fr); when closed, the content is inert. */}
              <div
                id={`layer-${layer.id}`}
                data-part="layer-content"
                data-open={layer.visible && !collapsed.has(layer.id)}
                inert={!(layer.visible && !collapsed.has(layer.id))}
                className="grid grid-rows-[0fr] opacity-0 transition-[grid-template-rows,opacity] duration-200 ease-out data-[open=true]:grid-rows-[1fr] data-[open=true]:opacity-100 motion-reduce:transition-none"
              >
                <div className="min-h-0 overflow-hidden">
                  <div className="flex flex-col gap-2 pt-2">
                    <ul className="m-0 flex list-none flex-col gap-1.5 p-0 pl-9 text-sm">
                      {layer.items.map((item) => (
                        <li
                          key={item.label}
                          data-kind={item.kind}
                          data-hidden={item.hidden}
                          data-separated={item.separated}
                          // A line above sets it apart: the classes or the scale after the kinds, the cluster after them.
                          className="flex items-start gap-2 data-[hidden=true]:[&>span]:opacity-50 data-[separated=true]:mt-1 data-[separated=true]:border-t data-[separated=true]:border-border data-[separated=true]:pt-2"
                        >
                          {item.color && (
                            <span
                              aria-hidden="true"
                              // A gradient (the heat map) becomes a bar; a colour, a circle.
                              className={`mt-0.5 h-4 shrink-0 rounded-full ${item.color.includes('gradient') ? 'w-10' : 'w-4'}`}
                              style={{ background: item.color }}
                            />
                          )}
                          <span className="flex flex-col">
                            {item.label}
                            {item.registrations > 0 && (
                              <span className="text-muted-foreground">
                                {t('legend.voters', { count: item.registrations, value: formatNumber(item.registrations) })}
                              </span>
                            )}
                          </span>
                          {item.kind && layer.kinds && (
                            <EyeSwap
                              label={t('legend.kinds.show', { kind: t(`legend.kinds.${item.kind}`) })}
                              shown={!item.hidden}
                              // At least one kind stays shown: the last one's eye cannot close.
                              disabled={!item.hidden && !layer.kinds[item.kind === 'duplicates' ? 'pluralities' : 'duplicates']}
                              onChange={(shown) => update(layer.id, { kinds: { ...layer.kinds!, [item.kind!]: shown } })}
                            />
                          )}
                        </li>
                      ))}
                    </ul>
                    {layer.display && (
                      // A button group where only one is pressed: the pressed one is a Button with its icon and the text
                      // (which expands when it appears and collapses when it leaves), the others IconButtons (the name
                      // goes in the label and tooltip).
                      <div data-part="display" className="pl-9">
                        <ButtonGroup
                          label={t('legend.display', { layer: title })}
                          variant="tool"
                          size="small"
                          // The whole width: the pressed button grows, the icon buttons keep their size.
                          className="flex w-[calc(100%+0.5rem)]"
                        >
                          {layerDisplays(layer.id).map((value) =>
                            layer.display === value ? (
                              <Button key={value} aria-pressed startIcon={DISPLAY_ICON[value]} className="flex-1 gap-0 px-2.5">
                                <span data-part="display-label" className="label-expand grid">
                                  <span className="overflow-hidden whitespace-nowrap">
                                    <span className="pl-1.5">{displayLabel(value)}</span>
                                  </span>
                                </span>
                              </Button>
                            ) : leaving?.layer === layer.id && leaving.display === value ? (
                              // The display just left: the text collapses, then the button becomes an icon.
                              <Button
                                key={value}
                                aria-pressed={false}
                                startIcon={DISPLAY_ICON[value]}
                                className="gap-0 px-2.5"
                                onClick={() => changeDisplay(layer, value)}
                              >
                                <span
                                  data-part="display-label"
                                  className="label-collapse grid"
                                  onAnimationEnd={() => setLeaving(undefined)}
                                >
                                  <span className="overflow-hidden whitespace-nowrap">
                                    <span className="pl-1.5">{displayLabel(value)}</span>
                                  </span>
                                </span>
                              </Button>
                            ) : (
                              <IconButton
                                key={value}
                                label={displayLabel(value)}
                                aria-pressed={false}
                                onClick={() => changeDisplay(layer, value)}
                                icon={DISPLAY_ICON[value]}
                              />
                            ),
                          )}
                        </ButtonGroup>
                      </div>
                    )}
                    {note && <p className="m-0 pl-9 text-xs text-muted-foreground">{note}</p>}
                    {/* Fit the layer, beside the opacity. */}
                    <div className="flex items-center gap-2 pl-7">
                      <IconButton
                        size="small"
                        label={t('legend.fit', { layer: title })}
                        onClick={() => onFrame(layer.id)}
                        icon={<CornersOutIcon weight="bold" />}
                      />
                      <Slider
                        label={t('legend.opacity', { layer: title })}
                        hideLabel
                        size="small"
                        value={layer.opacity}
                        onChange={(opacity: number) => update(layer.id, { opacity })}
                        formatValue={(value) => `${value}%`}
                        className="min-w-0 flex-1"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </li>
          )
        })}
      </ul>

      <section aria-labelledby="level-totals" className="flex flex-col items-center gap-3">
        <h3 id="level-totals" className="m-0 self-start text-base">
          {t('totals.title')}
        </h3>
        <DonutChart
          label={t('totals.chart')}
          size={180}
          total={false}
          data={[
            {
              label: t('legend.keep'),
              value: totals.aboveThresholds,
              color: 'success',
            },
            {
              label: t('legend.reenroll'),
              value: totals.belowThresholds,
              color: 'destructive',
            },
          ]}
          formatValue={formatNumber}
          showTableText={t('chart.showTable')}
          hideTableText={t('chart.hideTable')}
          tableHeaders={[t('totals.class'), t('totals.voters'), '%']}
        />
        <div className="grid w-full grid-cols-2 gap-3">
          <Statistic
            title={t('measures.totalVoters')}
            value={totals.totalVoters}
            formatter={(v) => formatNumber(Number(v))}
            valueClassName="text-base"
          />
          <Statistic
            title={t('measures.faceAndFingerprint')}
            value={totals.faceAndFingerprint}
            formatter={(v) => formatNumber(Number(v))}
            valueClassName="text-base"
          />
          <Statistic
            title={t('measures.fingerprint')}
            value={totals.fingerprint}
            formatter={(v) => formatNumber(Number(v))}
            valueClassName="text-base"
          />
          <Statistic title={t('measures.face')} value={totals.face} formatter={(v) => formatNumber(Number(v))} valueClassName="text-base" />
        </div>
      </section>
    </div>
  )
}

/** Each eye's place: the current one in view, the other shrunk away behind it. */
const eyeShown = 'scale-100 opacity-100'
const eyeGone = 'scale-50 opacity-0'

/**
 * A kind's eye, at the right of its legend item: a toggle button (aria-pressed) whose open eye swaps with the closed
 * one, as the theme's sun and moon.
 */
function EyeSwap({
  label,
  shown,
  disabled,
  onChange,
}: {
  label: string
  shown: boolean
  disabled: boolean
  onChange: (shown: boolean) => void
}) {
  const icon = 'col-start-1 row-start-1 transition duration-200 motion-reduce:transition-none'
  return (
    <button
      data-component="EyeSwap"
      type="button"
      aria-label={label}
      aria-pressed={shown}
      disabled={disabled}
      onClick={() => onChange(!shown)}
      className={cn(
        'ml-auto grid size-7 flex-none cursor-pointer place-items-center rounded-full border-0 bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent',
        focusRing,
      )}
    >
      <EyeIcon size={18} aria-hidden="true" className={cn(icon, shown ? eyeShown : eyeGone)} />
      <EyeSlashIcon size={18} aria-hidden="true" className={cn(icon, shown ? eyeGone : eyeShown)} />
    </button>
  )
}
