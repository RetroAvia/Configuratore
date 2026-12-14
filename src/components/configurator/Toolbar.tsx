import { memo, useEffect, useState } from 'react'
import type { ButtonHTMLAttributes, MouseEvent } from 'react'
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Copy,
  Crosshair,
  Eye,
  FlipHorizontal2,
  FlipVertical2,
  Grid3x3,
  Keyboard,
  Palette,
  Plus,
  Printer,
  Redo2,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Scissors,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  Upload,
} from 'lucide-react'
import { SCALE_SLIDER_STEPS, scaleToSliderValue, sliderValueToScale } from '../../hooks/useImageTransform'
import type { ImageTransform } from '../../hooks/useImageTransform'
import type { ImageLayer, LayerAdjustments, TextLayerFont, TextLayerMeta } from '../../types/layers'
import { DEFAULT_ADJUSTMENTS, getLayerAdjustments, hasCustomAdjustments } from '../../types/layers'
import { DEMO_PRESETS, type DemoPreset } from '../../data/presets'
import type { BambuPaletteSwatch } from '../../utils/bambuQuantize'
import { SVG_CUT_PRESETS, type SvgCutEffect, type SvgCutPreset } from '../../utils/svgCut'
import { TEXT_COLOR_SWATCHES } from '../../utils/textLayer'
import { playClick } from '../../utils/sound'
import { useLanguage } from '../../i18n/useLanguage'

interface ToolbarProps {
  layers: ImageLayer[]
  selectedLayerId: string | null
  selectedTransform: ImageTransform | null
  selectedCoverScale: number | null
  selectedAdjustments: LayerAdjustments | null
  selectedTextMeta: TextLayerMeta | null
  onSelectLayer: (id: string | null) => void
  onRemoveLayer: (id: string) => void
  onScaleChange: (scale: number) => void
  onRotationChange: (rotation: number) => void
  onQuickRotate: (deltaDeg: number) => void
  onCenterAndFit: () => void
  onReset: () => void
  onRequestAddImage: () => void
  onRequestReplaceSelected: () => void
  onDuplicateSelected: () => void
  onMoveLayerForward: () => void
  onMoveLayerBackward: () => void
  onUpdateAdjustments: (updater: (adj: LayerAdjustments) => LayerAdjustments) => void
  onLoadPreset: (preset: DemoPreset) => void
  onAddTextLayer: (meta: TextLayerMeta) => Promise<void>
  onUpdateTextLayer: (id: string, meta: TextLayerMeta) => Promise<void>
  onUndo: () => void
  onRedo: () => void
  canUndo: boolean
  canRedo: boolean
  showGrid: boolean
  onToggleGrid: (value: boolean) => void
  previewOriginal: boolean
  onTogglePreviewOriginal: () => void
  maxLayers: number
  /** Controlli specifici per custodie 3D stampate su Bambu Lab A1 (max 4 colori / taglio SVG). */
  case3dControls?: {
    mode: 'multicolor-4' | 'incisione-svg'
    onModeChange: (mode: 'multicolor-4' | 'incisione-svg') => void
    maxColors: number
    onMaxColorsChange: (colors: number) => void
    palette: BambuPaletteSwatch[]
    svgEffect: SvgCutEffect
    onSvgEffectChange: (effect: SvgCutEffect) => void
    onLoadSvgPreset: (preset: SvgCutPreset) => void
    caseDimensionsMm?: { width: number; height: number; depth: number }
  }
}

function IconButton({ children, onClick, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    playClick()
    onClick?.(e)
  }
  return (
    <button
      type="button"
      {...props}
      onClick={handleClick}
      className={`inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-surface-2 px-3 py-2 text-sm font-medium text-ink transition-all hover:border-primary/60 hover:bg-surface-2/70 active:scale-95 disabled:pointer-events-none disabled:opacity-40 ${props.className ?? ''}`}
    >
      {children}
    </button>
  )
}

const DEFAULT_TEXT_DRAFT: TextLayerMeta = {
  text: '',
  color: '#ffffff',
  font: 'sans',
  outline: true,
}

function Toolbar({
  layers,
  selectedLayerId,
  selectedTransform,
  selectedCoverScale,
  selectedAdjustments,
  selectedTextMeta,
  onSelectLayer,
  onRemoveLayer,
  onScaleChange,
  onRotationChange,
  onQuickRotate,
  onCenterAndFit,
  onReset,
  onRequestAddImage,
  onRequestReplaceSelected,
  onDuplicateSelected,
  onMoveLayerForward,
  onMoveLayerBackward,
  onUpdateAdjustments,
  onLoadPreset,
  onAddTextLayer,
  onUpdateTextLayer,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  showGrid,
  onToggleGrid,
  previewOriginal,
  onTogglePreviewOriginal,
  maxLayers,
  case3dControls,
}: ToolbarProps) {
  const { t, tr } = useLanguage()
  const [showTextEditor, setShowTextEditor] = useState(false)
  const [textDraft, setTextDraft] = useState<TextLayerMeta>(DEFAULT_TEXT_DRAFT)
  const [isApplyingText, setIsApplyingText] = useState(false)
  const [showAdjustments, setShowAdjustments] = useState(false)
  const [showPresets, setShowPresets] = useState(false)

  // Se l'utente seleziona uno strato di testo esistente, precompila il pannello per modificarlo al volo.
  useEffect(() => {
    if (selectedTextMeta) {
      setTextDraft(selectedTextMeta)
    }
  }, [selectedLayerId, selectedTextMeta])

  const hasImage = layers.length > 0
  const scalePercent =
    selectedTransform && selectedCoverScale ? Math.round((selectedTransform.scale / selectedCoverScale) * 100) : 100
  const isLowResolution = selectedTransform !== null && selectedTransform.scale > 2
  const selectedIndex = layers.findIndex((l) => l.id === selectedLayerId)
  const isAtFront = selectedIndex === -1 || selectedIndex === layers.length - 1
  const isAtBack = selectedIndex === -1 || selectedIndex === 0
  const adj = getLayerAdjustments(selectedAdjustments ?? undefined)
  const adjModified = hasCustomAdjustments(selectedAdjustments ?? undefined)
  const isEditingExistingText = Boolean(selectedLayerId && selectedTextMeta)

  const handleApplyText = async () => {
    if (!textDraft.text.trim() || isApplyingText) return
    setIsApplyingText(true)
    try {
      if (isEditingExistingText && selectedLayerId) {
        await onUpdateTextLayer(selectedLayerId, textDraft)
      } else {
        await onAddTextLayer(textDraft)
        setTextDraft((prev) => ({ ...prev, text: '' }))
        setShowTextEditor(false)
      }
    } finally {
      setIsApplyingText(false)
    }
  }

  return (
    <div className="card-3d flex flex-col gap-5 rounded-3xl border border-border bg-surface p-5 sm:p-6">
      {case3dControls && (
        <div className="rounded-2xl border border-accent/35 bg-surface-2/85 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wide text-accent">
              <Printer className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
              {t('bambu.badge')}
            </span>
            {case3dControls.caseDimensionsMm && (
              <span className="font-mono text-[10px] text-ink-muted">
                {case3dControls.caseDimensionsMm.width}×{case3dControls.caseDimensionsMm.height}×{case3dControls.caseDimensionsMm.depth} mm
              </span>
            )}
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-1.5 rounded-xl border border-border bg-surface p-1">
            <button
              type="button"
              onClick={() => {
                playClick()
                case3dControls.onModeChange('multicolor-4')
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors ${
                case3dControls.mode === 'multicolor-4'
                  ? 'bg-accent text-[#2a1d04] shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Palette className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
              {t('bambu.modeMulticolor')}
            </button>
            <button
              type="button"
              onClick={() => {
                playClick()
                case3dControls.onModeChange('incisione-svg')
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors ${
                case3dControls.mode === 'incisione-svg'
                  ? 'bg-accent text-[#2a1d04] shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Scissors className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
              {t('bambu.modeSvg')}
            </button>
          </div>

          {case3dControls.mode === 'multicolor-4' ? (
            <div className="mt-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-ink-muted">{t('bambu.colorsLabel')}</span>
                <div className="flex gap-1">
                  {[2, 3, 4].map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => {
                        playClick()
                        case3dControls.onMaxColorsChange(count)
                      }}
                      className={`rounded-lg border px-2.5 py-0.5 font-mono text-xs font-bold transition-colors ${
                        case3dControls.maxColors === count
                          ? 'border-accent bg-accent/20 text-accent'
                          : 'border-border bg-surface text-ink-muted hover:text-ink'
                      }`}
                    >
                      {count}
                    </button>
                  ))}
                </div>
              </div>
              {case3dControls.palette.length > 0 && (
                <div>
                  <p className="text-[11px] font-medium text-ink-muted">{t('bambu.paletteLabel')}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {case3dControls.palette.map((sw) => (
                      <span
                        key={sw.hex}
                        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2 py-0.5 font-mono text-[10px] text-ink"
                      >
                        <span
                          aria-hidden="true"
                          className="h-3 w-3 rounded-full border border-white/25"
                          style={{ backgroundColor: sw.hex }}
                        />
                        {sw.hex.toUpperCase()} · {sw.pct}%
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-ink-muted">{t('bambu.svgEffectLabel')}</span>
                <div className="flex gap-1">
                  {(['incavo', 'rilievo'] as const).map((fx) => (
                    <button
                      key={fx}
                      type="button"
                      onClick={() => {
                        playClick()
                        case3dControls.onSvgEffectChange(fx)
                      }}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                        case3dControls.svgEffect === fx
                          ? 'border-accent bg-accent/20 text-accent'
                          : 'border-border bg-surface text-ink-muted hover:text-ink'
                      }`}
                    >
                      {fx === 'incavo' ? t('bambu.svgRecessed') : t('bambu.svgRaised')}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-[11px] leading-relaxed text-ink-muted">{t('bambu.svgHint')}</p>
              {layers.length < maxLayers && (
                <div>
                  <p className="text-[11px] font-semibold text-ink">{t('bambu.svgPresetsTitle')}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {SVG_CUT_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          playClick()
                          case3dControls.onLoadSvgPreset(preset)
                        }}
                        className="rounded-lg border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-muted transition-colors hover:border-accent hover:text-ink"
                      >
                        {tr(preset.name, preset.nameI18n)}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <div>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">{t('toolbar.imageHeading')}</h2>
          {(canUndo || canRedo) && (
            <div className="flex gap-1.5">
              <IconButton
                onClick={onUndo}
                disabled={!canUndo}
                aria-label={t('toolbar.undo')}
                title={t('toolbar.undo')}
                className="px-2.5 py-1.5 text-sm"
              >
                <Undo2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </IconButton>
              <IconButton
                onClick={onRedo}
                disabled={!canRedo}
                aria-label={t('toolbar.redo')}
                title={t('toolbar.redo')}
                className="px-2.5 py-1.5 text-sm"
              >
                <Redo2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </IconButton>
            </div>
          )}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <IconButton onClick={onRequestAddImage} disabled={layers.length >= maxLayers}>
            {hasImage ? (
              <Plus className="h-4 w-4 text-accent" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Upload className="h-4 w-4 text-accent" strokeWidth={1.75} aria-hidden="true" />
            )}
            {hasImage ? t('toolbar.addImage') : case3dControls?.mode === 'incisione-svg' ? t('bambu.svgUploadBtn') : t('toolbar.uploadImage')}
          </IconButton>
          <IconButton
            onClick={() => setShowTextEditor((open) => !open)}
            disabled={!isEditingExistingText && layers.length >= maxLayers}
            className={showTextEditor || isEditingExistingText ? 'border-accent/60 bg-accent/10 text-accent' : ''}
          >
            <Type className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            {isEditingExistingText ? t('toolbar.editText') : t('toolbar.addText')}
          </IconButton>
          {hasImage && !isEditingExistingText && (
            <IconButton onClick={onRequestReplaceSelected} disabled={!selectedLayerId}>
              <RefreshCw className="h-4 w-4 text-ink-muted" strokeWidth={1.75} aria-hidden="true" />
              {t('toolbar.replaceSelected')}
            </IconButton>
          )}
        </div>

        {/* Pannello inserimento / modifica testo */}
        {(showTextEditor || isEditingExistingText) && (
          <div className="mt-3 rounded-2xl border border-border bg-surface-2 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="custom-text-input" className="text-xs font-semibold text-ink">
                {isEditingExistingText ? t('toolbar.editText') : t('toolbar.addText')}
              </label>
              <button
                type="button"
                onClick={() => setShowTextEditor(false)}
                className="text-xs text-ink-muted hover:text-ink"
              >
                {t('toast.dismiss')}
              </button>
            </div>
            <input
              id="custom-text-input"
              type="text"
              maxLength={36}
              value={textDraft.text}
              placeholder={t('toolbar.textPlaceholder')}
              onChange={(e) => setTextDraft((prev) => ({ ...prev, text: e.target.value }))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  void handleApplyText()
                }
              }}
              className="mt-2 w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus-visible:outline-2 focus-visible:outline-accent"
            />
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              {(['sans', 'mono', 'display'] as TextLayerFont[]).map((font) => (
                <button
                  key={font}
                  type="button"
                  onClick={() => {
                    playClick()
                    setTextDraft((prev) => ({ ...prev, font }))
                  }}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                    textDraft.font === font
                      ? 'border-primary bg-primary/15 text-ink'
                      : 'border-border bg-surface text-ink-muted hover:text-ink'
                  }`}
                >
                  {t(`toolbar.textFont.${font}`)}
                </button>
              ))}
            </div>
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5" role="radiogroup" aria-label={t('toolbar.textColorLabel')}>
                {TEXT_COLOR_SWATCHES.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    aria-label={swatch}
                    aria-checked={textDraft.color === swatch}
                    role="radio"
                    onClick={() => {
                      playClick()
                      setTextDraft((prev) => ({ ...prev, color: swatch }))
                    }}
                    className={`h-6 w-6 rounded-full border transition-transform ${
                      textDraft.color === swatch ? 'scale-110 border-accent ring-2 ring-accent/50' : 'border-white/25'
                    }`}
                    style={{ backgroundColor: swatch }}
                  />
                ))}
              </div>
              <label className="flex cursor-pointer items-center gap-1.5 text-xs text-ink-muted">
                <input
                  type="checkbox"
                  checked={textDraft.outline}
                  onChange={(e) => setTextDraft((prev) => ({ ...prev, outline: e.target.checked }))}
                  className="h-3.5 w-3.5 accent-primary"
                />
                {t('toolbar.textOutline')}
              </label>
            </div>
            <button
              type="button"
              disabled={!textDraft.text.trim() || isApplyingText}
              onClick={() => void handleApplyText()}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold text-white transition-all hover:brightness-110 disabled:pointer-events-none disabled:opacity-40"
              style={{ backgroundImage: 'linear-gradient(90deg, #c1272d, #e8b04b)' }}
            >
              <Type className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
              {isEditingExistingText ? t('toolbar.updateTextBtn') : t('toolbar.addTextBtn')}
            </button>
          </div>
        )}

        {/* Preset demo in 1 tap: subito visibili a canvas vuoto, apribili su richiesta se ci sono già immagini */}
        {layers.length < maxLayers && (
          <div className="mt-3">
            {hasImage && !showPresets ? (
              <button
                type="button"
                onClick={() => setShowPresets(true)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:text-ink"
              >
                <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                {t('toolbar.presetsToggle')}
              </button>
            ) : (
              <div className="rounded-2xl border border-border/80 bg-surface-2/70 p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <Sparkles className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} aria-hidden="true" />
                    {t('toolbar.presetsTitle')}
                  </p>
                  {hasImage && (
                    <button
                      type="button"
                      onClick={() => setShowPresets(false)}
                      className="text-[11px] text-ink-muted hover:text-ink"
                    >
                      {t('toast.dismiss')}
                    </button>
                  )}
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {DEMO_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        playClick()
                        onLoadPreset(preset)
                      }}
                      className="group flex items-center gap-2 rounded-xl border border-border bg-surface p-1.5 text-left transition-colors hover:border-primary/60"
                    >
                      <img
                        src={preset.previewUrl}
                        alt=""
                        aria-hidden="true"
                        width={44}
                        height={30}
                        className="h-7 w-10 shrink-0 rounded-md object-cover"
                      />
                      <span className="truncate text-[11px] font-medium text-ink-muted group-hover:text-ink">
                        {tr(preset.name, preset.nameI18n)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {hasImage && (
          <>
            <p className="mt-3 text-xs leading-relaxed text-ink-muted">
              {layers.length === 1
                ? t('toolbar.collageHintSingle')
                : t('toolbar.collageHintMultiple', { count: layers.length })}
            </p>

            <ul className="mt-2 flex flex-wrap gap-1.5">
              {layers.map((layer, index) => (
                <li
                  key={layer.id}
                  className={`flex items-center gap-1 rounded-full border py-0.5 pl-1 pr-0.5 text-xs font-medium transition-colors ${
                    layer.id === selectedLayerId
                      ? 'border-primary bg-primary/15 text-ink'
                      : 'border-border bg-surface-2 text-ink-muted'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      playClick()
                      onSelectLayer(layer.id)
                    }}
                    aria-pressed={layer.id === selectedLayerId}
                    className="flex items-center gap-1.5 rounded-full py-0.5 pl-0.5 pr-2 transition-colors hover:text-ink"
                  >
                    <img
                      src={layer.image.key}
                      alt=""
                      aria-hidden="true"
                      draggable={false}
                      className="h-7 w-7 rounded-full border border-border/60 bg-page object-cover"
                    />
                    {layer.textMeta ? layer.textMeta.text.slice(0, 12) : t('toolbar.imageLabel', { index: index + 1 })}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playClick()
                      onRemoveLayer(layer.id)
                    }}
                    aria-label={t('toolbar.removeImageAria', { index: index + 1 })}
                    className="grid h-6 w-6 place-items-center rounded-full text-ink-muted transition-colors hover:text-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>

            {layers.length >= maxLayers && (
              <p className="mt-2 text-[11px] text-ink-muted">{t('toolbar.maxReached', { max: maxLayers })}</p>
            )}
          </>
        )}
      </div>

      {!hasImage && <p className="-mt-2 text-xs leading-relaxed text-ink-muted">{t('toolbar.emptyHint')}</p>}

      {hasImage && (
        <div
          className={selectedTransform && !previewOriginal ? '' : 'pointer-events-none opacity-40'}
          aria-disabled={!selectedTransform || previewOriginal}
        >
          <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">
            {t('toolbar.positioningHeading')}
          </h2>
          {layers.length > 1 && selectedTransform && (
            <p className="mt-1 text-[11px] text-ink-muted">{t('toolbar.positioningHint')}</p>
          )}

          <div className="mt-3 space-y-4">
            <div>
              <div className="mb-1 flex items-center justify-between text-xs text-ink-muted">
                <label htmlFor="scale-range">{t('toolbar.sizeLabel')}</label>
                <span className="font-mono text-ink">{scalePercent}%</span>
              </div>
              <input
                id="scale-range"
                type="range"
                min={0}
                max={SCALE_SLIDER_STEPS}
                step={1}
                value={scaleToSliderValue(selectedTransform?.scale ?? 1)}
                aria-valuetext={`${scalePercent}%`}
                onChange={(e) => onScaleChange(sliderValueToScale(Number(e.target.value)))}
                disabled={!selectedTransform}
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs text-ink-muted">
                <label htmlFor="rotation-range">{t('toolbar.rotationLabel')}</label>
                <span className="font-mono text-ink">{Math.round(selectedTransform?.rotation ?? 0)}°</span>
              </div>
              <input
                id="rotation-range"
                type="range"
                min={-180}
                max={180}
                step={1}
                value={selectedTransform?.rotation ?? 0}
                aria-valuetext={`${Math.round(selectedTransform?.rotation ?? 0)}°`}
                onChange={(e) => onRotationChange(Number(e.target.value))}
                disabled={!selectedTransform}
              />
              <div className="mt-2 flex gap-2">
                <IconButton
                  className="flex-1 py-1.5 text-xs"
                  onClick={() => onQuickRotate(-90)}
                  disabled={!selectedTransform}
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  -90°
                </IconButton>
                <IconButton
                  className="flex-1 py-1.5 text-xs"
                  onClick={() => onQuickRotate(90)}
                  disabled={!selectedTransform}
                >
                  <RotateCw className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  +90°
                </IconButton>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <IconButton onClick={onCenterAndFit} disabled={!selectedTransform}>
              <Crosshair className="h-4 w-4 text-accent" strokeWidth={1.75} aria-hidden="true" />
              {t('toolbar.centerAndFit')}
            </IconButton>
            <IconButton onClick={onReset} disabled={!selectedTransform}>
              <RotateCcw className="h-4 w-4 text-ink-muted" strokeWidth={1.75} aria-hidden="true" />
              {t('toolbar.reset')}
            </IconButton>
          </div>

          <div className="mt-2 flex flex-wrap gap-2">
            <IconButton onClick={onDuplicateSelected} disabled={!selectedTransform || layers.length >= maxLayers}>
              <Copy className="h-4 w-4 text-ink-muted" strokeWidth={1.75} aria-hidden="true" />
              {t('toolbar.duplicate')}
            </IconButton>
            {layers.length > 1 && (
              <>
                <IconButton onClick={onMoveLayerBackward} disabled={!selectedTransform || isAtBack}>
                  <ArrowDown className="h-4 w-4 text-ink-muted" strokeWidth={1.75} aria-hidden="true" />
                  {t('toolbar.sendBackward')}
                </IconButton>
                <IconButton onClick={onMoveLayerForward} disabled={!selectedTransform || isAtFront}>
                  <ArrowUp className="h-4 w-4 text-ink-muted" strokeWidth={1.75} aria-hidden="true" />
                  {t('toolbar.bringForward')}
                </IconButton>
              </>
            )}
          </div>

          {/* Accordion Regolazioni immagine (luminosità, contrasto, saturazione, specchia H/V) */}
          <div className="mt-4 rounded-2xl border border-border bg-surface-2/60">
            <button
              type="button"
              onClick={() => setShowAdjustments((open) => !open)}
              aria-expanded={showAdjustments}
              className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-semibold text-ink"
            >
              <span className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-accent" strokeWidth={1.75} aria-hidden="true" />
                {t('toolbar.adjustmentsHeading')}
                {adjModified && <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />}
              </span>
              <ChevronDown
                className={`h-4 w-4 text-ink-muted transition-transform ${showAdjustments ? 'rotate-180' : ''}`}
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </button>
            {showAdjustments && (
              <div className="space-y-3 border-t border-border/80 px-3.5 py-3">
                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] text-ink-muted">
                    <label htmlFor="adj-brightness">{t('toolbar.brightness')}</label>
                    <span className="font-mono text-ink">{adj.brightness}%</span>
                  </div>
                  <input
                    id="adj-brightness"
                    type="range"
                    min={50}
                    max={150}
                    step={1}
                    value={adj.brightness}
                    disabled={!selectedTransform}
                    onChange={(e) =>
                      onUpdateAdjustments((prev) => ({ ...prev, brightness: Number(e.target.value) }))
                    }
                  />
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] text-ink-muted">
                    <label htmlFor="adj-contrast">{t('toolbar.contrast')}</label>
                    <span className="font-mono text-ink">{adj.contrast}%</span>
                  </div>
                  <input
                    id="adj-contrast"
                    type="range"
                    min={50}
                    max={150}
                    step={1}
                    value={adj.contrast}
                    disabled={!selectedTransform}
                    onChange={(e) => onUpdateAdjustments((prev) => ({ ...prev, contrast: Number(e.target.value) }))}
                  />
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] text-ink-muted">
                    <label htmlFor="adj-saturation">{t('toolbar.saturation')}</label>
                    <span className="font-mono text-ink">{adj.saturation}%</span>
                  </div>
                  <input
                    id="adj-saturation"
                    type="range"
                    min={0}
                    max={200}
                    step={1}
                    value={adj.saturation}
                    disabled={!selectedTransform}
                    onChange={(e) =>
                      onUpdateAdjustments((prev) => ({ ...prev, saturation: Number(e.target.value) }))
                    }
                  />
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <IconButton
                    className={`flex-1 py-1.5 text-xs ${adj.flipX ? 'border-accent/60 bg-accent/10 text-accent' : ''}`}
                    disabled={!selectedTransform}
                    onClick={() => onUpdateAdjustments((prev) => ({ ...prev, flipX: !prev.flipX }))}
                  >
                    <FlipHorizontal2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    {t('toolbar.flipX')}
                  </IconButton>
                  <IconButton
                    className={`flex-1 py-1.5 text-xs ${adj.flipY ? 'border-accent/60 bg-accent/10 text-accent' : ''}`}
                    disabled={!selectedTransform}
                    onClick={() => onUpdateAdjustments((prev) => ({ ...prev, flipY: !prev.flipY }))}
                  >
                    <FlipVertical2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    {t('toolbar.flipY')}
                  </IconButton>
                </div>
                {adjModified && (
                  <button
                    type="button"
                    onClick={() => {
                      playClick()
                      onUpdateAdjustments(() => ({ ...DEFAULT_ADJUSTMENTS }))
                    }}
                    className="text-[11px] font-semibold text-accent underline underline-offset-2 hover:text-ink"
                  >
                    {t('toolbar.resetAdjustments')}
                  </button>
                )}
              </div>
            )}
          </div>

          {isLowResolution && (
            <p
              role="status"
              className="mt-3 flex items-start gap-2 rounded-xl border border-warning/40 bg-warning/10 px-3 py-2 text-[11px] leading-relaxed text-ink-muted"
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" strokeWidth={1.75} aria-hidden="true" />
              <span>{t('toolbar.lowResWarning')}</span>
            </p>
          )}
        </div>
      )}

      {hasImage && (
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">
            {t('toolbar.precisionHeading')}
          </h2>
          <IconButton
            onClick={onTogglePreviewOriginal}
            className={`mt-3 w-full py-2 ${previewOriginal ? 'border-accent/60 bg-accent/10 text-accent' : ''}`}
          >
            <Eye className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            {previewOriginal ? t('toolbar.compareOriginalActive') : t('toolbar.compareOriginal')}
          </IconButton>
          <label className="mt-3 flex cursor-pointer items-center justify-between rounded-xl border border-border bg-surface-2 px-3 py-2 text-sm text-ink">
            <span className="flex items-center gap-2">
              <Grid3x3 className="h-4 w-4 text-ink-muted" strokeWidth={1.75} aria-hidden="true" />
              {t('toolbar.showGrid')}
            </span>
            <input
              type="checkbox"
              checked={showGrid}
              onChange={(e) => {
                playClick()
                onToggleGrid(e.target.checked)
              }}
              className="h-4 w-4 accent-primary"
            />
          </label>
          <p className="mt-2 text-xs leading-relaxed text-ink-muted">{t('toolbar.instructions')}</p>
          <p className="mt-2 hidden items-start gap-1.5 text-xs leading-relaxed text-ink-muted/80 lg:flex">
            <Keyboard className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{t('toolbar.keyboardHint')}</span>
          </p>
        </div>
      )}
    </div>
  )
}

export default memo(Toolbar)
