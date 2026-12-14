import { memo, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import type {
  CSSProperties,
  DragEvent,
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
  ReactElement,
  RefObject,
} from 'react'
import type { ProductConfig } from '../../types/product'
import type { ImageLayer } from '../../types/layers'
import { getLayerAdjustments, toCanvasFilter } from '../../types/layers'
import type { ImageTransform } from '../../hooks/useImageTransform'
import { clampScale, normalizeRotation } from '../../hooks/useImageTransform'
import {
  clipAreaToCssClipPath,
  clipAreaToSvgPath,
  getClipAreaCenter,
  simpleClipAreaToCssClipPath,
} from '../../utils/clipShapes'
import UploadPrompt from './UploadPrompt'
import { playSnap } from '../../utils/sound'
import { renderTintedBaseCanvas } from '../../utils/exportImage'
import { useLanguage } from '../../i18n/useLanguage'
import { Box, Check, Eye, Maximize2, SunMedium, ZoomIn } from 'lucide-react'

interface ConfiguratorCanvasProps {
  product: ProductConfig
  baseImageEl: HTMLImageElement | null
  /** La foto del prodotto non si è potuta caricare: al posto dello scheletro di caricamento compare un messaggio. */
  baseImageFailed?: boolean
  overlayImageEl: HTMLImageElement | null
  /** Mappa delle ombre della scocca, moltiplicata sopra al collage (vedi `ProductConfig.shadingImage`). */
  shadingImageEl: HTMLImageElement | null
  /** Tutti gli strati del collage, nell'ordine in cui sono stati aggiunti (l'ultimo è quello visivamente sopra). */
  layers: ImageLayer[]
  selectedLayerId: string | null
  onSelectLayer: (id: string | null) => void
  onUpdateLayerTransform: (id: string, updater: (transform: ImageTransform) => ImageTransform) => void
  showGrid: boolean
  debugCoordinates: boolean
  errorMessage: string | null
  /** Immagini trascinate sul configuratore: ne vengono accettate più di una alla volta, come dall'input file. */
  onFilesSelected: (files: File[]) => void
  onRequestUpload: () => void
  /** Quando true, nasconde temporaneamente il collage per mostrare la foto originale del prodotto (confronto prima/dopo). */
  previewOriginal: boolean
  /** Finitura scocca selezionata sulle console (badge informativo + leggero bagliore perimetrale). */
  shellFinish?: { label: string; color: string; translucent?: boolean } | null
  /** Colore filamento PLA selezionato (per tingere `baseImage` sulle custodie 3D). */
  baseTintColor?: string | null
  /** URL elaborati per ciascuno strato (es. quantizzati <=4 colori Bambu A1 o incisione SVG). */
  processedLayerSources?: Record<string, string>
  /** Se true, i filtri colore dello strato sono già applicati nell'immagine elaborata. */
  skipLayerCssFilter?: boolean
}

const SNAP_THRESHOLD = 14 // px nativi
/** Raggio visibile delle maniglie, in pixel sullo schermo (non in pixel della foto). */
const HANDLE_VISUAL_PX = 11
/** Raggio dell'area toccabile delle maniglie: 44 px di diametro, la misura minima consigliata per il tocco. */
const HANDLE_HIT_PX = 22
const ROTATE_HANDLE_GAP_PX = 34

function distance(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(b.x - a.x, b.y - a.y)
}

function angleBetweenDeg(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
}

/** Trasforma un punto espresso in coordinate LOCALI dell'immagine (origine al centro) in coordinate dello stage. */
function localToStage(lx: number, ly: number, t: ImageTransform): { x: number; y: number } {
  const rad = (t.rotation * Math.PI) / 180
  const sx = lx * t.scale
  const sy = ly * t.scale
  const rx = sx * Math.cos(rad) - sy * Math.sin(rad)
  const ry = sx * Math.sin(rad) + sy * Math.cos(rad)
  return { x: t.x + rx, y: t.y + ry }
}

/** Larghezza a schermo di un elemento, aggiornata quando cambia (rotazione del telefono, ridimensionamento). */
function useElementWidth(ref: RefObject<HTMLElement | null>): number {
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const element = ref.current
    if (!element) return
    setWidth(element.getBoundingClientRect().width)
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (entry) setWidth(entry.contentRect.width)
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])
  return width
}

interface CollageLayerViewProps {
  layer: ImageLayer
  alt: string
  nativeW: number
  nativeH: number
  /** Mappa delle ombre della scocca (`ProductConfig.shadingImage`), se il prodotto ne ha una. */
  shadingSrc: string | null
  /** Eventuale sorgente elaborata (Bambu 4-colori / taglio SVG). */
  overrideSrc?: string | null
  skipCssFilter?: boolean
}

/**
 * Uno strato del collage nell'anteprima.
 *
 * Se il prodotto ha una mappa delle ombre, lo strato diventa un piccolo
 * gruppo isolato: l'immagine del cliente con sopra la mappa in "multiply",
 * riportata nel sistema di riferimento del prodotto con la trasformazione
 * inversa dello strato e mascherata con i pixel dell'immagine stessa. Così
 * le ombre compaiono solo sopra la grafica del cliente, e dove l'area
 * resta scoperta si vede la foto originale: esattamente come nel render
 * esportato (`renderCollage` in `utils/exportImage.ts`).
 */
const CollageLayerView = memo(function CollageLayerView({
  layer,
  alt,
  nativeW,
  nativeH,
  shadingSrc,
  overrideSrc,
  skipCssFilter = false,
}: CollageLayerViewProps) {
  const { image, transform, adjustments } = layer
  const adj = getLayerAdjustments(adjustments)
  const fx = adj.flipX ? -1 : 1
  const fy = adj.flipY ? -1 : 1
  const filterCss = skipCssFilter ? 'none' : toCanvasFilter(adj)
  const activeSrc = overrideSrc || image.element.src
  const box: CSSProperties = {
    left: `${(transform.x / nativeW) * 100}%`,
    top: `${(transform.y / nativeH) * 100}%`,
    width: `${(image.width / nativeW) * 100}%`,
    height: `${(image.height / nativeH) * 100}%`,
    transform: `translate(-50%, -50%) rotate(${transform.rotation}deg) scale(${transform.scale * fx}, ${transform.scale * fy})`,
    transformOrigin: 'center center',
    maxWidth: 'none',
  }

  if (!shadingSrc) {
    return (
      <img
        src={activeSrc}
        alt={alt}
        draggable={false}
        className="absolute"
        style={{ ...box, filter: filterCss === 'none' ? undefined : filterCss }}
      />
    )
  }

  const mask = `url("${activeSrc}")`
  // Punto del prodotto p → punto dello strato u = c + F⁻¹·S⁻¹·R(−θ)·(p − T),
  // con F⁻¹ = F (±1). Così le ombre restano sempre dritte nel sistema del
  // prodotto mentre la grafica e la sua maschera possono specchiarsi liberamente.
  const inverse = [
    `translate(${(image.width / 2 / nativeW) * 100}%, ${(image.height / 2 / nativeH) * 100}%)`,
    `scale(${fx / transform.scale}, ${fy / transform.scale})`,
    `rotate(${-transform.rotation}deg)`,
    `translate(${(-transform.x / nativeW) * 100}%, ${(-transform.y / nativeH) * 100}%)`,
  ].join(' ')

  return (
    <div
      className="absolute overflow-hidden"
      style={{
        ...box,
        isolation: 'isolate',
        maskImage: mask,
        WebkitMaskImage: mask,
        maskSize: '100% 100%',
        WebkitMaskSize: '100% 100%',
        maskRepeat: 'no-repeat',
        WebkitMaskRepeat: 'no-repeat',
      }}
    >
      <img
        src={activeSrc}
        alt={alt}
        draggable={false}
        className="absolute inset-0 h-full w-full"
        style={{ maxWidth: 'none', filter: filterCss === 'none' ? undefined : filterCss }}
      />
      <img
        src={shadingSrc}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pointer-events-none absolute left-0 top-0 select-none"
        style={{
          width: `${(nativeW / image.width) * 100}%`,
          height: `${(nativeH / image.height) * 100}%`,
          maxWidth: 'none',
          transform: inverse,
          transformOrigin: '0 0',
          mixBlendMode: 'multiply',
        }}
      />
    </div>
  )
})

type InteractionMode = 'idle' | 'move' | 'pinch'

function ConfiguratorCanvas({
  product,
  baseImageEl,
  baseImageFailed = false,
  overlayImageEl,
  shadingImageEl,
  layers,
  selectedLayerId,
  onSelectLayer,
  onUpdateLayerTransform,
  showGrid,
  debugCoordinates,
  errorMessage,
  onFilesSelected,
  onRequestUpload,
  previewOriginal,
  shellFinish,
  baseTintColor,
  processedLayerSources,
  skipLayerCssFilter = false,
}: ConfiguratorCanvasProps) {
  const { t } = useLanguage()
  const clipId = useId()
  /** Lo "stage": un riquadro con le proporzioni della foto, dove tutto è posizionato in percentuale. */
  const stageRef = useRef<HTMLDivElement>(null)
  const [inspect3D, setInspect3D] = useState(false)
  const [tilt3D, setTilt3D] = useState({ rx: 0, ry: 0, gx: 30, gy: 25 })
  const [studioBackdrop, setStudioBackdrop] = useState<'obsidian' | 'brass' | 'light'>('obsidian')
  const [isDraggingFile, setIsDraggingFile] = useState(false)
  const [isInteracting, setIsInteracting] = useState(false)
  const [snap, setSnap] = useState({ x: false, y: false })
  const [debugPos, setDebugPos] = useState<{ x: number; y: number } | null>(null)

  const pointersRef = useRef(new Map<number, { x: number; y: number }>())
  const modeRef = useRef<InteractionMode>('idle')
  // Lo strato manipolato dal gesto in corso: il pizzico agisce sempre sullo
  // strato scelto dal PRIMO dito, anche se il secondo tocca un altro strato.
  const activeLayerIdRef = useRef<string | null>(null)
  const moveStartRef = useRef<{ pointer: { x: number; y: number }; x: number; y: number } | null>(null)
  const pinchStartRef = useRef<{ dist: number; angle: number; scale: number; rotation: number } | null>(null)
  const scaleDragPointerId = useRef<number | null>(null)
  const rotateDragPointerId = useRef<number | null>(null)
  // Le maniglie lavorano per differenza rispetto al punto in cui sono state
  // afferrate: con un'area toccabile grande, afferrarle un po' di lato non
  // deve far "saltare" scala o rotazione al primo movimento.
  const scaleStartRef = useRef<{ dist: number; scale: number } | null>(null)
  const rotateStartRef = useRef<{ angle: number; rotation: number } | null>(null)

  const { width: nativeW, height: nativeH } = product.canvas

  // Se il prodotto supporta la tinta PLA dinamica (custodie 3D), genera la base tinta una volta sola per colore
  const tintedBaseSrc = useMemo(() => {
    if (!baseImageEl || !product.supportsBaseTint || !baseTintColor) return null
    try {
      const c = renderTintedBaseCanvas(baseImageEl, Math.min(900, nativeW), Math.round((Math.min(900, nativeW) * nativeH) / nativeW), baseTintColor)
      return c.toDataURL('image/png')
    } catch {
      return null
    }
  }, [baseImageEl, product.supportsBaseTint, baseTintColor, nativeW, nativeH])
  const effectiveBaseSrc = tintedBaseSrc ?? baseImageEl?.src ?? ''

  // ─── Inquadratura ─────────────────────────────────────────────────────────
  // Per gli orologi l'area da personalizzare è una piccola parte della foto
  // (il display è circa il 7% dell'immagine): l'editor parte "zoomato" sulla
  // cassa, con un pulsante per vedere il prodotto intero. Lo stage resta
  // identico — cambia solo quale porzione è visibile — quindi coordinate,
  // gesti ed export non cambiano.
  const editorView = product.editorView
  const [zoomed, setZoomed] = useState(false)
  useEffect(() => setZoomed(false), [editorView])
  const view = zoomed && editorView ? editorView : { x: 0, y: 0, width: nativeW, height: nativeH }
  const isEditing = selectedLayerId !== null && !previewOriginal
  const stageStyle: CSSProperties = {
    width: `${(nativeW / view.width) * 100}%`,
    left: `${(-view.x / view.width) * 100}%`,
    top: `${(-view.y / view.height) * 100}%`,
    aspectRatio: `${nativeW} / ${nativeH}`,
    containerType: 'inline-size',
    // Al tocco: con un'immagine selezionata le dita la spostano (niente
    // scorrimento della pagina); senza selezione la pagina scorre
    // normalmente anche sopra l'anteprima. Prima l'intero riquadro bloccava
    // sempre lo scorrimento: su telefono, con un prodotto alto quanto lo
    // schermo, per scorrere restavano solo i 16 px di margine. Si esce dalla
    // modifica con "Fatto" o toccando fuori dall'immagine.
    // (La proprietà va sull'elemento HTML: sugli elementi SVG interni i
    // browser la ignorano.)
    touchAction: isEditing ? 'none' : 'manipulation',
  }

  const stageWidthPx = useElementWidth(stageRef)
  /** Quanti pixel della foto corrispondono a un pixel sullo schermo. */
  const nativePerPx = stageWidthPx > 0 ? nativeW / stageWidthPx : nativeW / 600

  const toNative = useCallback(
    (clientX: number, clientY: number) => {
      const el = stageRef.current
      if (!el) return { x: 0, y: 0 }
      const rect = el.getBoundingClientRect()
      const scale = rect.width / nativeW
      return { x: (clientX - rect.left) / scale, y: (clientY - rect.top) / scale }
    },
    [nativeW],
  )

  // Le clip area "compound" (contorno + fori) si ritagliano sul solo
  // contorno esterno; per ogni foro si ridisegna sopra, con il suo ritaglio,
  // un frammento della foto originale del prodotto.
  const isCompoundClip = product.clipArea.type === 'compound'
  const holeClipPaths = useMemo(() => {
    const holes = product.clipArea.type === 'compound' ? product.clipArea.holes : []
    return holes.map((hole) => simpleClipAreaToCssClipPath(hole, product.canvas))
  }, [product.clipArea, product.canvas])
  const clipPathCss = useMemo(() => clipAreaToCssClipPath(product.clipArea, product.canvas), [product])
  const clipOutlineD = useMemo(() => clipAreaToSvgPath(product.clipArea), [product])
  /** Solo il contorno esterno: limita le zone cliccabili degli strati all'area personalizzabile. */
  const clipOuterD = useMemo(
    () => clipAreaToSvgPath(product.clipArea.type === 'compound' ? product.clipArea.outer : product.clipArea),
    [product],
  )
  const clipCenter = useMemo(() => getClipAreaCenter(product.clipArea), [product])

  const selectedLayer = useMemo(() => layers.find((l) => l.id === selectedLayerId) ?? null, [layers, selectedLayerId])

  const handleRadius = HANDLE_VISUAL_PX * nativePerPx
  // L'area toccabile delle maniglie non supera un quarto del lato corto
  // dell'immagine: su un'immagine piccola le quattro maniglie non devono
  // coprirla tutta, altrimenti non si riesce più a trascinarla.
  const handleHitRadius = selectedLayer
    ? Math.max(
        handleRadius,
        Math.min(
          HANDLE_HIT_PX * nativePerPx,
          (Math.min(selectedLayer.image.width, selectedLayer.image.height) * selectedLayer.transform.scale) / 4,
        ),
      )
    : HANDLE_HIT_PX * nativePerPx
  const rotateGap = ROTATE_HANDLE_GAP_PX * nativePerPx
  const strokeUnit = nativePerPx

  const corners = useMemo(() => {
    if (!selectedLayer) return []
    const hw = selectedLayer.image.width / 2
    const hh = selectedLayer.image.height / 2
    return [
      localToStage(-hw, -hh, selectedLayer.transform),
      localToStage(hw, -hh, selectedLayer.transform),
      localToStage(hw, hh, selectedLayer.transform),
      localToStage(-hw, hh, selectedLayer.transform),
    ]
  }, [selectedLayer])

  const rotateHandlePos = useMemo(() => {
    if (!selectedLayer) return null
    const rad = (selectedLayer.transform.rotation * Math.PI) / 180
    const halfH = (selectedLayer.image.height / 2) * selectedLayer.transform.scale
    const dist = halfH + rotateGap
    return { x: selectedLayer.transform.x + Math.sin(rad) * dist, y: selectedLayer.transform.y - Math.cos(rad) * dist }
  }, [selectedLayer, rotateGap])

  // ─── Drag & drop di file (aggiunge sempre NUOVI strati) ───────────────────
  // `dragenter`/`dragleave` scattano anche passando da un elemento figlio
  // all'altro: contando entrate e uscite l'evidenziazione non sfarfalla.
  const dragDepthRef = useRef(0)

  const handleDragEnter = (e: DragEvent) => {
    if (!e.dataTransfer.types.includes('Files')) return
    dragDepthRef.current += 1
    setIsDraggingFile(true)
  }
  const handleDragOver = (e: DragEvent) => {
    // Necessario perché il browser consideri quest'area una destinazione valida.
    e.preventDefault()
  }
  const handleDragLeave = () => {
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)
    if (dragDepthRef.current === 0) setIsDraggingFile(false)
  }
  const handleDrop = (e: DragEvent) => {
    e.preventDefault()
    dragDepthRef.current = 0
    setIsDraggingFile(false)
    const files = Array.from(e.dataTransfer.files ?? [])
    if (files.length > 0) onFilesSelected(files)
  }

  // ─── Sposta / pizzica uno strato ──────────────────────────────────────────
  const handleLayerPointerDown = (layerId: string) => (e: ReactPointerEvent<SVGRectElement>) => {
    const isFirstPointer = pointersRef.current.size === 0

    // Al tocco, uno strato NON selezionato si seleziona e basta: il gesto non
    // lo sposta. Così su telefono si può scorrere la pagina anche sopra
    // un'immagine (vedi `touchAction` più sotto) e non si spostano immagini
    // per sbaglio mentre si scorre.
    if (e.pointerType === 'touch' && isFirstPointer && layerId !== selectedLayerId) {
      onSelectLayer(layerId)
      return
    }

    e.currentTarget.setPointerCapture(e.pointerId)
    const native = toNative(e.clientX, e.clientY)
    pointersRef.current.set(e.pointerId, native)
    setIsInteracting(true)

    if (isFirstPointer) {
      onSelectLayer(layerId)
      activeLayerIdRef.current = layerId
      modeRef.current = 'move'
      const layer = layers.find((l) => l.id === layerId)
      moveStartRef.current = layer ? { pointer: native, x: layer.transform.x, y: layer.transform.y } : null
    } else {
      const activeLayer = layers.find((l) => l.id === activeLayerIdRef.current)
      if (!activeLayer) return
      const pts = Array.from(pointersRef.current.values()).slice(0, 2)
      modeRef.current = 'pinch'
      pinchStartRef.current = {
        dist: distance(pts[0], pts[1]),
        angle: angleBetweenDeg(pts[0], pts[1]),
        scale: activeLayer.transform.scale,
        rotation: activeLayer.transform.rotation,
      }
    }
  }

  const handleSurfacePointerMove = (e: ReactPointerEvent<SVGRectElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return
    const native = toNative(e.clientX, e.clientY)
    pointersRef.current.set(e.pointerId, native)
    if (debugCoordinates) setDebugPos(native)

    const activeId = activeLayerIdRef.current
    if (!activeId) return

    if (modeRef.current === 'move' && moveStartRef.current) {
      let nx = moveStartRef.current.x + native.x - moveStartRef.current.pointer.x
      let ny = moveStartRef.current.y + native.y - moveStartRef.current.pointer.y
      const snappedX = Math.abs(nx - clipCenter.x) < SNAP_THRESHOLD
      const snappedY = Math.abs(ny - clipCenter.y) < SNAP_THRESHOLD
      if (snappedX) nx = clipCenter.x
      if (snappedY) ny = clipCenter.y
      if ((snappedX && !snap.x) || (snappedY && !snap.y)) playSnap()
      if (snappedX !== snap.x || snappedY !== snap.y) setSnap({ x: snappedX, y: snappedY })
      onUpdateLayerTransform(activeId, (t) => ({ ...t, x: nx, y: ny }))
    } else if (modeRef.current === 'pinch' && pinchStartRef.current && pointersRef.current.size >= 2) {
      const pts = Array.from(pointersRef.current.values()).slice(0, 2)
      const factor = distance(pts[0], pts[1]) / (pinchStartRef.current.dist || 1)
      const nextScale = pinchStartRef.current.scale * factor
      const nextRotation =
        pinchStartRef.current.rotation + (angleBetweenDeg(pts[0], pts[1]) - pinchStartRef.current.angle)
      onUpdateLayerTransform(activeId, (t) => ({
        ...t,
        scale: clampScale(nextScale),
        rotation: normalizeRotation(nextRotation),
      }))
    }
  }

  // Se lo strato che si sta trascinando sparisce a metà gesto (Canc, Annulla,
  // ✕ nella barra degli strumenti) il suo rettangolo viene smontato e il
  // "pointerup" non arriva mai: senza questa pulizia il dito restava
  // registrato e ogni trascinamento successivo veniva scambiato per un
  // pizzico.
  useEffect(() => {
    const activeId = activeLayerIdRef.current
    if (activeId === null || layers.some((layer) => layer.id === activeId)) return
    pointersRef.current.clear()
    modeRef.current = 'idle'
    activeLayerIdRef.current = null
    moveStartRef.current = null
    pinchStartRef.current = null
    setIsInteracting(false)
  }, [layers])

  const handleSurfacePointerEnd = (e: ReactPointerEvent<SVGRectElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return
    pointersRef.current.delete(e.pointerId)
    setSnap({ x: false, y: false })
    if (pointersRef.current.size === 0) {
      modeRef.current = 'idle'
      setIsInteracting(false)
      activeLayerIdRef.current = null
    } else {
      const remaining = Array.from(pointersRef.current.values())[0]
      const activeLayer = layers.find((l) => l.id === activeLayerIdRef.current)
      modeRef.current = 'move'
      moveStartRef.current = activeLayer
        ? { pointer: remaining, x: activeLayer.transform.x, y: activeLayer.transform.y }
        : null
    }
  }

  // ─── Maniglia d'angolo (scala uniforme) ───────────────────────────────────
  const handleCornerPointerDown = (e: ReactPointerEvent<SVGCircleElement>) => {
    if (!selectedLayer) return
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    scaleDragPointerId.current = e.pointerId
    const native = toNative(e.clientX, e.clientY)
    scaleStartRef.current = {
      dist: Math.hypot(native.x - selectedLayer.transform.x, native.y - selectedLayer.transform.y) || 1,
      scale: selectedLayer.transform.scale,
    }
    setIsInteracting(true)
  }
  const handleCornerPointerMove = (e: ReactPointerEvent<SVGCircleElement>) => {
    const start = scaleStartRef.current
    if (scaleDragPointerId.current !== e.pointerId || !selectedLayer || !start) return
    const native = toNative(e.clientX, e.clientY)
    if (debugCoordinates) setDebugPos(native)
    const dist = Math.hypot(native.x - selectedLayer.transform.x, native.y - selectedLayer.transform.y)
    onUpdateLayerTransform(selectedLayer.id, (t) => ({ ...t, scale: clampScale((start.scale * dist) / start.dist) }))
  }
  const handleCornerPointerEnd = (e: ReactPointerEvent<SVGCircleElement>) => {
    if (scaleDragPointerId.current === e.pointerId) scaleDragPointerId.current = null
    if (pointersRef.current.size === 0) setIsInteracting(false)
  }

  // ─── Maniglia di rotazione ────────────────────────────────────────────────
  const handleRotatePointerDown = (e: ReactPointerEvent<SVGCircleElement>) => {
    if (!selectedLayer) return
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    rotateDragPointerId.current = e.pointerId
    const native = toNative(e.clientX, e.clientY)
    rotateStartRef.current = {
      angle: angleBetweenDeg(selectedLayer.transform, native),
      rotation: selectedLayer.transform.rotation,
    }
    setIsInteracting(true)
  }
  const handleRotatePointerMove = (e: ReactPointerEvent<SVGCircleElement>) => {
    const start = rotateStartRef.current
    if (rotateDragPointerId.current !== e.pointerId || !selectedLayer || !start) return
    const native = toNative(e.clientX, e.clientY)
    if (debugCoordinates) setDebugPos(native)
    const angleDeg = angleBetweenDeg(selectedLayer.transform, native)
    onUpdateLayerTransform(selectedLayer.id, (t) => ({
      ...t,
      rotation: normalizeRotation(start.rotation + angleDeg - start.angle),
    }))
  }
  const handleRotatePointerEnd = (e: ReactPointerEvent<SVGCircleElement>) => {
    if (rotateDragPointerId.current === e.pointerId) rotateDragPointerId.current = null
    if (pointersRef.current.size === 0) setIsInteracting(false)
  }

  // ─── Rotellina del mouse (zoom desktop) ───────────────────────────────────
  // Registrata a mano con `{ passive: false }`: la prop `onWheel` di React è
  // "passive" e non permette di fermare lo scorrimento della pagina.
  const wheelStateRef = useRef({ selectedLayerId, previewOriginal })
  useEffect(() => {
    wheelStateRef.current = { selectedLayerId, previewOriginal }
  }, [selectedLayerId, previewOriginal])

  useEffect(() => {
    const element = stageRef.current
    if (!element) return
    const handleWheel = (event: globalThis.WheelEvent) => {
      const { selectedLayerId: activeId, previewOriginal: isPreviewing } = wheelStateRef.current
      if (!activeId || isPreviewing) return
      event.preventDefault()
      const factor = Math.exp(-event.deltaY * 0.0015)
      onUpdateLayerTransform(activeId, (transform) => ({ ...transform, scale: clampScale(transform.scale * factor) }))
    }
    element.addEventListener('wheel', handleWheel, { passive: false })
    return () => element.removeEventListener('wheel', handleWheel)
  }, [onUpdateLayerTransform])

  const handleStagePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (debugCoordinates) setDebugPos(toNative(e.clientX, e.clientY))
    if (inspect3D && e.pointerType === 'mouse') {
      const rect = e.currentTarget.getBoundingClientRect()
      const px = (e.clientX - rect.left) / rect.width
      const py = (e.clientY - rect.top) / rect.height
      setTilt3D({
        rx: (0.5 - py) * 18,
        ry: (px - 0.5) * 20,
        gx: px * 100,
        gy: py * 100,
      })
    }
  }

  const handleEmptyAreaClick = () => {
    if (previewOriginal) return
    if (layers.length === 0) onRequestUpload()
    else onSelectLayer(null)
  }

  const showCollage = layers.length > 0 && !previewOriginal
  /** L'area di ritaglio si comporta da pulsante di caricamento solo finché il collage è vuoto. */
  const isUploadArea = layers.length === 0 && !previewOriginal

  const gridLines = useMemo(() => {
    if (!showGrid) return null
    const lines: ReactElement[] = []
    const steps = 10
    for (let i = 1; i < steps; i++) {
      const isCenter = i === steps / 2
      const x = (nativeW / steps) * i
      const y = (nativeH / steps) * i
      const common = {
        stroke: '#ffffff',
        strokeOpacity: isCenter ? 0.35 : 0.12,
        strokeWidth: (isCenter ? 1.5 : 1) * strokeUnit,
      }
      lines.push(<line key={`v${i}`} x1={x} y1={0} x2={x} y2={nativeH} {...common} />)
      lines.push(<line key={`h${i}`} x1={0} y1={y} x2={nativeW} y2={y} {...common} />)
    }
    return lines
  }, [showGrid, nativeW, nativeH, strokeUnit])

  const buttonClass =
    'glass-surface pointer-events-auto inline-flex items-center gap-1 sm:gap-1.5 rounded-full border border-border/70 px-2.5 py-1.5 text-[11px] sm:px-3 sm:py-2 sm:text-xs font-semibold text-ink shadow-lg transition-colors hover:border-primary/60'

  const backdropBackground =
    studioBackdrop === 'brass'
      ? 'radial-gradient(circle at 50% 35%, #3a2a1d 0%, #1c1410 68%, #120d0b 100%)'
      : studioBackdrop === 'light'
        ? 'radial-gradient(circle at 50% 30%, #f7f3ec 0%, #e4dccf 100%)'
        : undefined

  return (
    <div className="w-full">
      {/* Finestra visibile: mostra l'intera foto o, per gli orologi, solo la cassa. */}
      <div
        className="card-3d stage-fit relative w-full select-none overflow-hidden rounded-[2rem] border border-border bg-surface transition-shadow duration-500"
        style={
          {
            aspectRatio: `${view.width} / ${view.height}`,
            ['--stage-ratio' as string]: view.width / view.height,
            background: backdropBackground,
            transform: inspect3D
              ? `perspective(1100px) rotateX(${tilt3D.rx.toFixed(2)}deg) rotateY(${tilt3D.ry.toFixed(2)}deg) scale(0.97)`
              : undefined,
            transition: 'transform 180ms ease-out, box-shadow 500ms ease',
            ...(shellFinish
              ? { boxShadow: `0 25px 50px -12px rgba(0, 0, 0, 0.75), 0 0 0 1px ${shellFinish.color}55, 0 0 36px -10px ${shellFinish.color}38` }
              : {}),
          } as CSSProperties
        }
        onPointerLeave={() => inspect3D && setTilt3D({ rx: 4, ry: -6, gx: 30, gy: 25 })}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {inspect3D && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20"
            style={{
              background: `radial-gradient(360px circle at ${tilt3D.gx.toFixed(1)}% ${tilt3D.gy.toFixed(1)}%, rgba(232, 176, 75, 0.24), rgba(255, 255, 255, 0.08) 38%, transparent 72%)`,
              mixBlendMode: 'screen',
            }}
          />
        )}
        <div ref={stageRef} className="absolute" style={stageStyle} onPointerMove={handleStagePointerMove}>
          {/* 1. Foto del prodotto */}
          {baseImageEl ? (
            <img
              src={effectiveBaseSrc}
              alt=""
              aria-hidden="true"
              draggable={false}
              width={nativeW}
              height={nativeH}
              className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover"
            />
          ) : baseImageFailed ? (
            <div className="absolute inset-0 flex items-center justify-center bg-surface-2 p-6 text-center text-sm text-ink-muted">
              {t('configuratorCanvas.baseImageError')}
            </div>
          ) : (
            <div className="absolute inset-0 animate-pulse bg-surface-2" />
          )}

          {/* 2. Area personalizzabile (solo contorno esterno): gli strati del
              collage con le ombre della scocca, oppure l'invito al caricamento.
              Finché il collage è vuoto l'area È il pulsante di caricamento,
              raggiungibile anche da tastiera. */}
          <div
            className={previewOriginal ? 'absolute inset-0' : 'absolute inset-0 cursor-pointer'}
            style={{ clipPath: clipPathCss, fontSize: `clamp(10px, ${2.6 * (view.width / nativeW)}cqw, 22px)` }}
            onClick={handleEmptyAreaClick}
            {...(isUploadArea
              ? {
                  role: 'button',
                  tabIndex: 0,
                  'aria-label': t('configuratorCanvas.uploadAria'),
                  onKeyDown: (event: ReactKeyboardEvent<HTMLDivElement>) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      onRequestUpload()
                    }
                  },
                }
              : {})}
          >
            {showCollage ? (
              layers.map((layer, index) => (
                <CollageLayerView
                  key={layer.id}
                  layer={layer}
                  alt={t('configuratorCanvas.layerAlt', { index: index + 1 })}
                  nativeW={nativeW}
                  nativeH={nativeH}
                  shadingSrc={shadingImageEl?.src ?? null}
                  overrideSrc={processedLayerSources?.[layer.id] ?? null}
                  skipCssFilter={skipLayerCssFilter}
                />
              ))
            ) : previewOriginal ? null : (
              <UploadPrompt isDraggingFile={isDraggingFile} errorMessage={errorMessage} compact={isCompoundClip} />
            )}
          </div>

          {/* 3. Fori (schermo, tasti): ridisegnano sopra un ritaglio della foto
              originale, così nessuno strato del collage vi compare mai. */}
          {baseImageEl &&
            holeClipPaths.map((holeClip, i) => (
              <img
                key={i}
                src={effectiveBaseSrc}
                alt=""
                aria-hidden="true"
                draggable={false}
                className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover"
                style={{ clipPath: holeClip }}
              />
            ))}

          {/* 4. Eventuale livello sopra (es. cifre del display), non interattivo */}
          {overlayImageEl && (
            <img
              src={overlayImageEl.src}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover"
            />
          )}

          {/* 5. Overlay di editing: zone cliccabili, griglia, guide, contorno e maniglie */}
          {!previewOriginal && (
            <svg
              className="absolute inset-0 h-full w-full"
              viewBox={`0 0 ${nativeW} ${nativeH}`}
              style={{ pointerEvents: 'none' }}
            >
              <defs>
                <clipPath id={clipId}>
                  <path d={clipOuterD} />
                </clipPath>
              </defs>

              {/* Una superficie per OGNI strato, nello stesso ordine delle
                  immagini (l'ultima riceve per prima i clic). Sono ritagliate
                  sull'area personalizzabile: le parti di un'immagine che
                  escono dall'area sono invisibili, quindi non devono nemmeno
                  "rubare" i clic o il trascinamento. */}
              <g clipPath={`url(#${clipId})`}>
                {layers.map((layer) => (
                  <rect
                    key={layer.id}
                    x={-layer.image.width / 2}
                    y={-layer.image.height / 2}
                    width={layer.image.width}
                    height={layer.image.height}
                    transform={`translate(${layer.transform.x} ${layer.transform.y}) rotate(${layer.transform.rotation}) scale(${layer.transform.scale})`}
                    fill="transparent"
                    style={{
                      pointerEvents: 'all',
                      cursor: isInteracting && layer.id === selectedLayerId ? 'grabbing' : 'grab',
                    }}
                    onPointerDown={handleLayerPointerDown(layer.id)}
                    onPointerMove={handleSurfacePointerMove}
                    onPointerUp={handleSurfacePointerEnd}
                    onPointerCancel={handleSurfacePointerEnd}
                  />
                ))}
              </g>

              {gridLines}

              {snap.x && (
                <line
                  x1={clipCenter.x}
                  y1={0}
                  x2={clipCenter.x}
                  y2={nativeH}
                  stroke="#e8b04b"
                  strokeWidth={2 * strokeUnit}
                  strokeDasharray={`${8 * strokeUnit} ${6 * strokeUnit}`}
                />
              )}
              {snap.y && (
                <line
                  x1={0}
                  y1={clipCenter.y}
                  x2={nativeW}
                  y2={clipCenter.y}
                  stroke="#e8b04b"
                  strokeWidth={2 * strokeUnit}
                  strokeDasharray={`${8 * strokeUnit} ${6 * strokeUnit}`}
                />
              )}

              <path
                d={clipOutlineD}
                fill="none"
                stroke="#ffffff"
                strokeOpacity={0.55}
                strokeWidth={1.5 * strokeUnit}
                strokeDasharray={`${8 * strokeUnit} ${6 * strokeUnit}`}
              />

              {selectedLayer && corners.length === 4 && (
                <>
                  {/* Contorno tratteggiato dello strato selezionato. */}
                  <polygon
                    points={corners.map((c) => `${c.x},${c.y}`).join(' ')}
                    fill="none"
                    stroke="#e8b04b"
                    strokeOpacity={0.85}
                    strokeWidth={2 * strokeUnit}
                    strokeDasharray={`${8 * strokeUnit} ${6 * strokeUnit}`}
                  />
                  {rotateHandlePos && (
                    <line
                      x1={selectedLayer.transform.x}
                      y1={selectedLayer.transform.y}
                      x2={rotateHandlePos.x}
                      y2={rotateHandlePos.y}
                      stroke="#ffffff"
                      strokeOpacity={0.6}
                      strokeWidth={1.5 * strokeUnit}
                    />
                  )}
                  {corners.map((corner, i) => (
                    <g key={i}>
                      <circle
                        cx={corner.x}
                        cy={corner.y}
                        r={handleRadius}
                        fill="#ffffff"
                        stroke="#c1272d"
                        strokeWidth={handleRadius * 0.25}
                      />
                      {/* Area toccabile più grande della maniglia visibile. */}
                      <circle
                        cx={corner.x}
                        cy={corner.y}
                        r={handleHitRadius}
                        fill="transparent"
                        style={{ pointerEvents: 'all', cursor: 'nwse-resize' }}
                        onPointerDown={handleCornerPointerDown}
                        onPointerMove={handleCornerPointerMove}
                        onPointerUp={handleCornerPointerEnd}
                        onPointerCancel={handleCornerPointerEnd}
                      />
                    </g>
                  ))}
                  {rotateHandlePos && (
                    <g>
                      <circle
                        cx={rotateHandlePos.x}
                        cy={rotateHandlePos.y}
                        r={handleRadius}
                        fill="#e8b04b"
                        stroke="#ffffff"
                        strokeWidth={handleRadius * 0.25}
                      />
                      <circle
                        cx={rotateHandlePos.x}
                        cy={rotateHandlePos.y}
                        r={handleHitRadius}
                        fill="transparent"
                        style={{ pointerEvents: 'all', cursor: 'grab' }}
                        onPointerDown={handleRotatePointerDown}
                        onPointerMove={handleRotatePointerMove}
                        onPointerUp={handleRotatePointerEnd}
                        onPointerCancel={handleRotatePointerEnd}
                      />
                    </g>
                  )}
                </>
              )}
            </svg>
          )}
        </div>

        {/* Comandi sovrapposti alla finestra */}
        <div className="pointer-events-none absolute inset-x-2.5 top-2.5 sm:inset-x-3 sm:top-3 flex items-start justify-between gap-1.5 sm:gap-2">
          <div className="flex flex-wrap items-center gap-1 sm:gap-2">
            {previewOriginal && (
              <span
                aria-hidden="true"
                className="glass-surface inline-flex items-center gap-1.5 rounded-full border border-border/60 px-3 py-1.5 text-xs font-semibold text-ink"
              >
                <Eye className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} />
              </span>
            )}
            {editorView && (
              <button type="button" onClick={() => setZoomed((current) => !current)} className={buttonClass}>
                {zoomed ? (
                  <Maximize2 className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <ZoomIn className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} aria-hidden="true" />
                )}
                {zoomed ? t('configuratorCanvas.showWhole') : t('configuratorCanvas.zoomIn')}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setInspect3D((cur) => {
                  const next = !cur
                  if (next) setTilt3D({ rx: 5, ry: -8, gx: 30, gy: 25 })
                  return next
                })
              }}
              aria-pressed={inspect3D}
              className={
                inspect3D
                  ? 'pointer-events-auto inline-flex items-center gap-1 sm:gap-1.5 rounded-full border border-accent bg-accent/20 px-2.5 py-1.5 text-[11px] sm:px-3 sm:py-2 sm:text-xs font-semibold text-accent shadow-lg backdrop-blur-md transition-colors'
                  : buttonClass
              }
            >
              <Box className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} aria-hidden="true" />
              {t('configuratorCanvas.inspect3d')}
            </button>
            <button
              type="button"
              onClick={() =>
                setStudioBackdrop((cur) =>
                  cur === 'obsidian' ? 'brass' : cur === 'brass' ? 'light' : 'obsidian',
                )
              }
              aria-label={t('configuratorCanvas.backdropAria')}
              className={buttonClass}
            >
              <SunMedium className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} aria-hidden="true" />
              {t(`configuratorCanvas.backdrop.${studioBackdrop}` as const)}
            </button>
            {shellFinish && !previewOriginal && (
              <span className="glass-surface inline-flex items-center gap-1.5 rounded-full border border-border/70 px-3 py-1.5 text-[11px] font-semibold text-ink shadow-lg">
                <span
                  aria-hidden="true"
                  className={shellFinish.translucent ? 'swatch-glass h-3 w-3 rounded-full' : 'h-3 w-3 rounded-full border border-white/25'}
                  style={
                    shellFinish.translucent
                      ? ({ ['--swatch-color' as string]: shellFinish.color } as CSSProperties)
                      : { backgroundColor: shellFinish.color }
                  }
                />
                {t('configuratorCanvas.shellBadge', { label: shellFinish.label })}
              </span>
            )}
          </div>
          {selectedLayer && !previewOriginal && (
            <button type="button" onClick={() => onSelectLayer(null)} className={buttonClass}>
              <Check className="h-3.5 w-3.5 text-success" strokeWidth={2} aria-hidden="true" />
              {t('configuratorCanvas.done')}
            </button>
          )}
        </div>

        {debugCoordinates && debugPos && !previewOriginal && (
          <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-black/70 px-2 py-1 font-mono text-xs text-accent">
            x: {Math.round(debugPos.x)}, y: {Math.round(debugPos.y)}
          </div>
        )}
      </div>
    </div>
  )
}

/**
 * `memo`: il componente padre si aggiorna a ogni movimento del dito durante
 * un trascinamento; il canvas si ridisegna solo quando cambia qualcosa che lo
 * riguarda.
 */
export default memo(ConfiguratorCanvas)
