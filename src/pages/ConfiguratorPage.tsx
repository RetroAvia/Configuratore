import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { getCategory } from '../data/categories'
import { getProduct, getProductsByCategory } from '../data/products'
import NotFoundPage from './NotFoundPage'
import ConfiguratorCanvas from '../components/configurator/ConfiguratorCanvas'
import Toolbar from '../components/configurator/Toolbar'
import PricingPanel from '../components/configurator/PricingPanel'
import SendPanel from '../components/configurator/SendPanel'
import type { SendChannel } from '../components/configurator/SendPanel'
import StickyTotalBar from '../components/configurator/StickyTotalBar'
import { HelpCircle, Link2, Sparkles } from 'lucide-react'
import GuidedTour, { TOUR_STORAGE_KEY } from '../components/configurator/GuidedTour'
import type { ImageLayer, LayerAdjustments, TextLayerMeta } from '../types/layers'
import { getLayerAdjustments, toCanvasFilter } from '../types/layers'
import type { ClipShape } from '../types/product'
import { quantizeImageElement, type BambuPaletteSwatch } from '../utils/bambuQuantize'
import { renderEngravedSvg, type SvgCutEffect, type SvgCutPreset } from '../utils/svgCut'
import { useHtmlImageStatus } from '../hooks/useHtmlImage'
import { clampScale, normalizeRotation } from '../hooks/useImageTransform'
import { MAX_LAYERS, useCollage } from '../hooks/useCollage'
import { useOrderDraft } from '../hooks/useOrderDraft'
import { ImageLoadError, loadImageFromFile } from '../utils/fileValidation'
import { downloadBlob, renderPrintFile, renderProductComposite } from '../utils/exportImage'
import { renderQuoteCard } from '../utils/exportQuoteCard'
import { DEMO_PRESETS, loadPresetImage, type DemoPreset } from '../data/presets'
import { renderTextLayerImage } from '../utils/textLayer'
import { playBack, playError, playExportSuccess, playUpload } from '../utils/sound'
import {
  buildOrderSummary,
  compactSelections,
  computeTotal,
  formatOrderSummaryText,
  formatTotal,
  getStartingPrice,
  hasBaseLine,
} from '../utils/pricing'
import { buildConfigUrl } from '../utils/shareConfig'
import { canShareImage, shareImages } from '../utils/share'
import { absoluteUrl, SITE_NAME } from '../config/site'
import { usePageMeta } from '../hooks/usePageMeta'
import { useStructuredData } from '../hooks/useStructuredData'
import { useToasts } from '../hooks/useToasts'
import ToastStack from '../components/common/ToastStack'
import { useLanguage } from '../i18n/useLanguage'
import type { TranslationKey } from '../i18n/translations'
import { trackEvent } from '../utils/analytics'

/** Area fittizia usata solo quando il prodotto non esiste (la pagina mostra comunque "non trovato"). */
const FALLBACK_CLIP: ClipShape = { type: 'rect', x: 0, y: 0, width: 1, height: 1 }

/** Immagini del prodotto usate per comporre il render. */
interface RenderSources {
  base: HTMLImageElement | null
  overlay: HTMLImageElement | null
  shading: HTMLImageElement | null
}

/** Render generato, legato allo stato esatto del collage (e alle immagini del prodotto) da cui è nato. */
interface RenderResult {
  layers: ImageLayer[]
  sources: RenderSources
  variantKey: string
  blob: Blob
  /** True se il file è già stato scaricato sul dispositivo del cliente. */
  downloaded: boolean
}

/**
 * Quando scaricare il render: `none` mai (serve solo il file, es. per la
 * condivisione), `once` solo se questa versione non è ancora stata scaricata
 * (invio via email/Instagram), `always` sempre (pulsante di download).
 */
type RenderDownload = 'none' | 'once' | 'always'

/**
 * Ricostruisce il messaggio d'errore di un `ImageLoadError` nella lingua
 * corrente, a partire dal codice e dai dati strutturati in `err.meta`.
 */
function getImageErrorMessage(
  err: ImageLoadError,
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string,
): string {
  switch (err.code) {
    case 'unsupported-type':
      return t('errors.unsupportedType', { fileType: err.meta?.fileType ?? '' })
    case 'too-large':
      return t('errors.tooLarge', { sizeMB: err.meta?.sizeMB ?? '', maxMB: err.meta?.maxMB ?? '' })
    case 'heic-unsupported':
      return t('errors.heic')
    case 'decode-error':
    default:
      return t('errors.decodeError')
  }
}

export default function ConfiguratorPage() {
  const { categorySlug = '', modelSlug = '' } = useParams()
  const [searchParams] = useSearchParams()
  const debugCoordinates = searchParams.get('debug') === '1'

  const category = getCategory(categorySlug)
  const product = category ? getProduct(categorySlug, modelSlug) : undefined
  const pricing = product?.pricing
  const clipArea = product?.clipArea ?? FALLBACK_CLIP
  const { t, tr, locale } = useLanguage()

  usePageMeta({
    title: product ? `${product.name} — ${SITE_NAME}` : t('configuratorPage.notFoundMetaTitle'),
    description: product
      ? t('configuratorPage.metaDescription', {
          productName: product.name,
          priceText: product.pricing
            ? t('configuratorPage.metaPriceSuffix', { price: formatTotal(getStartingPrice(product.pricing), locale) })
            : '',
          description: tr(product.description, product.descriptionI18n),
        })
      : undefined,
    // Il percorso canonico NON include la query string: un link di
    // configurazione condiviso (`?c=…`) punta allo stesso prodotto.
    path: product ? `/${product.categorySlug}/${product.slug}` : undefined,
    noindex: !product,
  })

  // Dati strutturati Schema.org: WebApplication gratuita non commerciale + BreadcrumbList.
  const structuredData = useMemo(() => {
    if (!product) return null
    return {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: `${product.name} — ${SITE_NAME}`,
      description: product.description,
      applicationCategory: 'DesignApplication',
      operatingSystem: 'All',
      isAccessibleForFree: true,
      url: absoluteUrl(`/${product.categorySlug}/${product.slug}`),
      image: absoluteUrl(product.baseImage),
    }
  }, [product])
  useStructuredData(structuredData)

  const breadcrumbData = useMemo(() => {
    if (!product || !category) return null
    return {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: SITE_NAME, item: absoluteUrl('/') },
        {
          '@type': 'ListItem',
          position: 2,
          name: tr(category.name, category.nameI18n),
          item: absoluteUrl(`/${category.slug}`),
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: product.name,
          item: absoluteUrl(`/${product.categorySlug}/${product.slug}`),
        },
      ],
    }
  }, [product, category, tr])
  useStructuredData(breadcrumbData)

  const { image: baseImageEl, failed: baseImageFailed } = useHtmlImageStatus(product?.baseImage)
  const overlayImage = useHtmlImageStatus(product?.overlayImage)
  const shadingImage = useHtmlImageStatus(product?.shadingImage)
  const overlayImageEl = overlayImage.image
  const shadingImageEl = shadingImage.image
  // Il render si può comporre solo con la foto del prodotto e, se previsti,
  // overlay e ombre già caricati (o definitivamente non disponibili).
  const productImagesReady =
    baseImageEl !== null &&
    (!product?.overlayImage || overlayImageEl !== null || overlayImage.failed) &&
    (!product?.shadingImage || shadingImageEl !== null || shadingImage.failed)
  const renderSources = useMemo<RenderSources>(
    () => ({ base: baseImageEl, overlay: overlayImageEl, shading: shadingImageEl }),
    [baseImageEl, overlayImageEl, shadingImageEl],
  )

  const productKey = `${categorySlug}/${modelSlug}`
  const collage = useCollage(productKey, clipArea)
  const { layers, selectedLayerId, setSelectedLayerId, updateLayerTransform, updateLayerAdjustments, updateTextLayer } = collage
  const selectedLayer = layers.find((layer) => layer.id === selectedLayerId) ?? null

  const order = useOrderDraft(pricing, categorySlug, modelSlug)

  // `errorMessage` alimenta il messaggio dentro l'area di caricamento (quando
  // non c'è ancora nessuna immagine); i toast sono la notifica visibile per
  // tutti gli altri casi, quando quell'area non è più a schermo.
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const { toasts, pushToast, dismissToast } = useToasts()
  const [isExporting, setIsExporting] = useState(false)
  const [isGeneratingQuoteCard, setIsGeneratingQuoteCard] = useState(false)
  const [isSharing, setIsSharing] = useState(false)
  const [isGeneratingPrintFile, setIsGeneratingPrintFile] = useState(false)
  const [showGrid, setShowGrid] = useState(false)
  const [previewOriginal, setPreviewOriginal] = useState(false)
  const [rightsAccepted, setRightsAccepted] = useState(false)
  /** True dopo che il cliente ha usato un canale di invio: da lì in poi chiudere la pagina non richiede conferma. */
  const [requestSent, setRequestSent] = useState(false)
  // `canShareImage()` interroga il browser una volta sola: il risultato non cambia durante la visita.
  const [canShareRender] = useState(() => canShareImage())

  /**
   * Ultimo render generato. È valido solo finché il collage è ESATTAMENTE
   * quello da cui è nato: qualunque modifica (anche solo uno spostamento) lo
   * rende superato. Prima restava valido dopo uno spostamento o una
   * rotazione, e "Condividi", "Scarica di nuovo" e il biglietto preventivo
   * inviavano la versione vecchia senza che il cliente se ne accorgesse.
   */
  const [bambuMaxColors, setBambuMaxColors] = useState(4)

  const { selections, notes, contact, orderCode } = order
  const total = pricing ? computeTotal(pricing, selections) : null

  const isCase3d = Boolean(product?.allowSvgCut || product?.maxPrintColors || product?.supportsBaseTint)
  const case3dMode: 'multicolor-4' | 'incisione-svg' =
    selections['tecnica-stampa'] === 'incisione-svg' ? 'incisione-svg' : 'multicolor-4'
  const svgEffect: SvgCutEffect = selections['stile-svg'] === 'rilievo' ? 'rilievo' : 'incavo'

  const baseTintColor = useMemo(() => {
    if (!pricing || !product?.supportsBaseTint) return null
    const baseGroup = pricing.groups.find((g) => g.id === 'colore-pla-base')
    const selectedOpt = baseGroup?.options.find((o) => o.id === selections['colore-pla-base'])
    return selectedOpt?.color ?? baseGroup?.options[0]?.color ?? null
  }, [pricing, product?.supportsBaseTint, selections])

  const renderVariantKey = `${baseTintColor ?? ''}|${isCase3d ? case3dMode : ''}|${bambuMaxColors}|${svgEffect}`

  const processedCase3d = useMemo(() => {
    const sources: Record<string, string> = {}
    const canvases: Record<string, HTMLCanvasElement> = {}
    if (!isCase3d || layers.length === 0) {
      return { sources, canvases, palette: [] as BambuPaletteSwatch[] }
    }
    if (case3dMode === 'multicolor-4') {
      const merged = new Map<string, BambuPaletteSwatch>()
      for (const layer of layers) {
        const filterCss = toCanvasFilter(getLayerAdjustments(layer.adjustments))
        const res = quantizeImageElement(layer.image.element, layer.image.key, bambuMaxColors, filterCss)
        sources[layer.id] = res.dataUrl
        canvases[layer.id] = res.canvas
        for (const sw of res.palette) {
          const existing = merged.get(sw.hex)
          if (!existing || sw.pct > existing.pct) {
            merged.set(sw.hex, sw)
          }
        }
      }
      const palette = Array.from(merged.values())
        .sort((a, b) => b.pct - a.pct)
        .slice(0, bambuMaxColors)
      return { sources, canvases, palette }
    }
    const tint = baseTintColor ?? '#242529'
    for (const layer of layers) {
      const res = renderEngravedSvg(layer.image.element, layer.image.key, svgEffect, tint)
      sources[layer.id] = res.dataUrl
      canvases[layer.id] = res.canvas
    }
    return { sources, canvases, palette: [] as BambuPaletteSwatch[] }
  }, [isCase3d, layers, case3dMode, bambuMaxColors, svgEffect, baseTintColor])

  const [lastRender, setLastRender] = useState<RenderResult | null>(null)
  const currentRender =
    lastRender &&
    lastRender.layers === layers &&
    lastRender.sources === renderSources &&
    lastRender.variantKey === renderVariantKey
      ? lastRender
      : null
  /** Render in corso: due richieste ravvicinate per lo stesso collage aspettano lo stesso lavoro. */
  const renderJobRef = useRef<{ layers: ImageLayer[]; sources: RenderSources; variantKey: string; promise: Promise<Blob> } | null>(null)
  /** Versione del collage di cui il render è già stato scaricato (un ref: due clic ravvicinati non scaricano due volte). */
  const downloadedLayersRef = useRef<ImageLayer[] | null>(null)
  /** File di stampa già pronto per il collage attuale (serve alla condivisione, che deve partire subito). */
  const printFileRef = useRef<{ layers: ImageLayer[]; variantKey: string; blob: Blob } | null>(null)

  // Azzeramento dello stato di pagina a ogni cambio di prodotto.
  useEffect(() => {
    setLastRender(null)
    setErrorMessage(null)
    setPreviewOriginal(false)
    setRightsAccepted(false)
    setRequestSent(false)
    setBambuMaxColors(product?.maxPrintColors ?? 4)
  }, [productKey, product?.maxPrintColors])

  // Avviso prima di chiudere la pagina con un collage non ancora inviato:
  // le immagini non vengono salvate da nessuna parte e andrebbero perse.
  useEffect(() => {
    if (layers.length === 0 || requestSent) return
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      // Necessario per alcuni browser meno recenti.
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [layers.length, requestSent])

  const addFileInputRef = useRef<HTMLInputElement>(null)
  const replaceFileInputRef = useRef<HTMLInputElement>(null)
  const replaceTargetIdRef = useRef<string | null>(null)

  const showError = useCallback(
    (message: string) => {
      playError()
      setErrorMessage(message)
      pushToast(message, 'error')
    },
    [pushToast],
  )

  // ─── Immagini ─────────────────────────────────────────────────────────────

  /** Aggiunge uno o più strati al collage (caricamento, trascinamento o selezione multipla). */
  const handleAddImageFiles = (files: File[]) => {
    const available = collage.availableSlots()
    if (available <= 0) {
      showError(t('configuratorPage.errorMaxLayers', { max: MAX_LAYERS }))
      return
    }
    const accepted = files.slice(0, available)
    if (files.length > accepted.length) {
      showError(t('configuratorPage.errorMaxLayersPartial', { max: MAX_LAYERS, added: accepted.length }))
    } else {
      setErrorMessage(null)
    }

    for (const file of accepted) {
      const slot = collage.reserveSlot()
      if (!slot) break
      loadImageFromFile(file, { allowSvg: Boolean(product?.allowSvgCut) })
        .then(({ element, url, width, height, isSvg }) => {
          const added = slot.add({ key: url, element, width, height, isSvg })
          if (!added) return
          playUpload()
          trackEvent('image_uploaded', { product: modelSlug, category: categorySlug })
        })
        .catch((err: unknown) => {
          slot.cancel()
          showError(
            err instanceof ImageLoadError ? getImageErrorMessage(err, t) : t('configuratorPage.errorUnexpectedAdd'),
          )
        })
    }
  }

  /** Sostituisce solo la FOTO di uno strato esistente, mantenendone posizione e rotazione. */
  const handleReplaceLayerFile = (id: string, file: File) => {
    loadImageFromFile(file, { allowSvg: Boolean(product?.allowSvgCut) })
      .then(({ element, url, width, height, isSvg }) => {
        if (!collage.replaceImage(id, { key: url, element, width, height, isSvg })) return
        setErrorMessage(null)
        playUpload()
      })
      .catch((err: unknown) => {
        showError(
          err instanceof ImageLoadError ? getImageErrorMessage(err, t) : t('configuratorPage.errorUnexpectedReplace'),
        )
      })
  }

  const openAddFilePicker = useCallback(() => addFileInputRef.current?.click(), [])
  const openReplacePicker = () => {
    if (!selectedLayerId) return
    replaceTargetIdRef.current = selectedLayerId
    replaceFileInputRef.current?.click()
  }

  const handleAddFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    // I file vengono copiati in un array PRIMA di azzerare il campo: azzerarlo
    // svuota anche la FileList originale.
    const files = e.target.files ? Array.from(e.target.files) : []
    e.target.value = ''
    if (files.length > 0) handleAddImageFiles(files)
  }

  const handleReplaceFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    const targetId = replaceTargetIdRef.current
    replaceTargetIdRef.current = null
    e.target.value = ''
    if (file && targetId) handleReplaceLayerFile(targetId, file)
  }

  const handleDuplicateLayer = () => {
    if (selectedLayerId) collage.duplicateLayer(selectedLayerId)
  }

  const handleScaleChange = useCallback(
    (scale: number) => {
      if (selectedLayerId) updateLayerTransform(selectedLayerId, (tr) => ({ ...tr, scale: clampScale(scale) }))
    },
    [selectedLayerId, updateLayerTransform],
  )

  const handleRotationChange = useCallback(
    (rotation: number) => {
      if (selectedLayerId)
        updateLayerTransform(selectedLayerId, (tr) => ({ ...tr, rotation: normalizeRotation(rotation) }))
    },
    [selectedLayerId, updateLayerTransform],
  )

  const handleQuickRotate = useCallback(
    (delta: number) => {
      if (selectedLayerId)
        updateLayerTransform(selectedLayerId, (tr) => ({ ...tr, rotation: normalizeRotation(tr.rotation + delta) }))
    },
    [selectedLayerId, updateLayerTransform],
  )

  const handleUpdateAdjustments = useCallback(
    (updater: (adj: LayerAdjustments) => LayerAdjustments) => {
      if (selectedLayerId) updateLayerAdjustments(selectedLayerId, updater)
    },
    [selectedLayerId, updateLayerAdjustments],
  )

  const handleLoadPreset = useCallback(
    (preset: DemoPreset) => {
      const slot = collage.reserveSlot()
      if (!slot) {
        showError(t('configuratorPage.errorMaxLayers', { max: MAX_LAYERS }))
        return
      }
      setErrorMessage(null)
      loadPresetImage(preset)
        .then((img) => {
          if (!slot.add(img)) return
          playUpload()
          trackEvent('image_uploaded', { product: modelSlug, category: categorySlug })
        })
        .catch(() => {
          slot.cancel()
          showError(t('configuratorPage.errorUnexpectedAdd'))
        })
    },
    [collage, showError, t, modelSlug, categorySlug],
  )

  const handleLoadSvgPreset = useCallback(
    (preset: SvgCutPreset) => {
      const file = new File([preset.svg], `${preset.id}.svg`, { type: 'image/svg+xml' })
      const slot = collage.reserveSlot()
      if (!slot) {
        showError(t('configuratorPage.errorMaxLayers', { max: MAX_LAYERS }))
        return
      }
      setErrorMessage(null)
      loadImageFromFile(file, { allowSvg: true })
        .then(({ element, url, width, height, isSvg }) => {
          if (!slot.add({ key: url, element, width, height, isSvg })) return
          playUpload()
          trackEvent('image_uploaded', { product: modelSlug, category: categorySlug })
        })
        .catch(() => {
          slot.cancel()
          showError(t('configuratorPage.errorUnexpectedAdd'))
        })
    },
    [collage, showError, t, modelSlug, categorySlug],
  )

  const lastPresetIdxRef = useRef(-1)
  const handleInspireMe = useCallback(() => {
    if (DEMO_PRESETS.length === 0) return
    let idx = Math.floor(Math.random() * DEMO_PRESETS.length)
    if (DEMO_PRESETS.length > 1 && idx === lastPresetIdxRef.current) {
      idx = (idx + 1) % DEMO_PRESETS.length
    }
    lastPresetIdxRef.current = idx
    handleLoadPreset(DEMO_PRESETS[idx])
  }, [handleLoadPreset])

  const [tourOpen, setTourOpen] = useState(() => {
    try {
      return localStorage.getItem(TOUR_STORAGE_KEY) !== 'done'
    } catch {
      return false
    }
  })

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return
      const activeTag = document.activeElement?.tagName
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return
      const k = e.key.toLowerCase()
      if (k === 'z' && !e.shiftKey) {
        if (collage.canUndo) {
          e.preventDefault()
          collage.undo()
        }
      } else if (k === 'y' || (k === 'z' && e.shiftKey)) {
        if (collage.canRedo) {
          e.preventDefault()
          collage.redo()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [collage])

  const handleAddTextLayer = useCallback(
    async (meta: TextLayerMeta) => {
      const slot = collage.reserveSlot()
      if (!slot) {
        showError(t('configuratorPage.errorMaxLayers', { max: MAX_LAYERS }))
        return
      }
      setErrorMessage(null)
      try {
        const img = await renderTextLayerImage(meta)
        if (!slot.add(img, { textMeta: meta })) return
        playUpload()
      } catch {
        slot.cancel()
        showError(t('configuratorPage.errorUnexpectedAdd'))
      }
    },
    [collage, showError, t],
  )

  const handleUpdateTextLayer = useCallback(
    async (id: string, meta: TextLayerMeta) => {
      setErrorMessage(null)
      try {
        const img = await renderTextLayerImage(meta)
        if (updateTextLayer(id, img, meta)) playUpload()
      } catch {
        showError(t('configuratorPage.errorUnexpectedReplace'))
      }
    },
    [updateTextLayer, showError, t],
  )

  // ─── Render ───────────────────────────────────────────────────────────────

  /**
   * Restituisce il render aggiornato del collage, generandolo solo se quello
   * esistente è superato (o riusando quello già in preparazione). Restituisce
   * null solo se il collage è vuoto.
   */
  const ensureRender = async (download: RenderDownload): Promise<Blob | null> => {
    if (layers.length === 0) return null
    if (!product || !baseImageEl || !productImagesReady) throw new Error('Immagini del prodotto non ancora pronte.')
    const snapshot = layers
    const sources = renderSources

    let blob: Blob
    if (currentRender) {
      blob = currentRender.blob
    } else {
      const job = renderJobRef.current
      if (job && job.layers === snapshot && job.sources === sources && job.variantKey === renderVariantKey) {
        blob = await job.promise
      } else {
        const promise = renderProductComposite({
          product,
          baseImageEl,
          layers: snapshot.map((layer) => ({
            element: layer.image.element,
            sourceCanvas: isCase3d ? processedCase3d.canvases[layer.id] : undefined,
            drawWidth: layer.image.width,
            drawHeight: layer.image.height,
            transform: layer.transform,
            adjustments: layer.adjustments,
          })),
          overlayImageEl,
          shadingImageEl,
          baseTintColor,
        })
        renderJobRef.current = { layers: snapshot, sources, variantKey: renderVariantKey, promise }
        try {
          blob = await promise
        } finally {
          if (renderJobRef.current?.promise === promise) renderJobRef.current = null
        }
        trackEvent('render_generated', { product: product.slug, category: product.categorySlug })
      }
    }

    if (download === 'always' || (download === 'once' && downloadedLayersRef.current !== snapshot)) {
      downloadBlob(blob, product.exportFileName)
      downloadedLayersRef.current = snapshot
    }
    setLastRender({
      layers: snapshot,
      sources,
      variantKey: renderVariantKey,
      blob,
      downloaded: downloadedLayersRef.current === snapshot,
    })
    return blob
  }

  /** Il file di stampa del collage attuale, generato una volta sola per versione. */
  const ensurePrintFile = async (): Promise<Blob> => {
    if (!product) throw new Error('Prodotto non trovato.')
    const cached = printFileRef.current
    if (cached && cached.layers === layers && cached.variantKey === renderVariantKey) return cached.blob
    const snapshot = layers
    const blob = await renderPrintFile(
      product,
      snapshot.map((layer) => ({
        element: layer.image.element,
        sourceCanvas:
          isCase3d && case3dMode === 'multicolor-4' ? processedCase3d.canvases[layer.id] : undefined,
        drawWidth: layer.image.width,
        drawHeight: layer.image.height,
        transform: layer.transform,
        adjustments: layer.adjustments,
      })),
    )
    printFileRef.current = { layers: snapshot, variantKey: renderVariantKey, blob }
    return blob
  }

  const handleExport = async () => {
    if (!product) return
    setIsExporting(true)
    setErrorMessage(null)
    try {
      // Pulsante di download: il file viene sempre scaricato (se il collage non
      // è cambiato si riscarica quello già pronto, senza rigenerarlo).
      if (await ensureRender('always')) playExportSuccess()
    } catch {
      showError(t('configuratorPage.errorExport'))
    } finally {
      setIsExporting(false)
    }
  }

  // ─── Keyboard ─────────────────────────────────────────────────────────────
  // Frecce per spostare, +/- per ridimensionare, [ e ] per ruotare, Canc per
  // rimuovere, Esc per deselezionare, Ctrl/Cmd+Z e Ctrl/Cmd+Y per annulla e
  // ripeti. Disattivate quando il focus è su un campo di testo.
  const keyboardRef = useRef({ undo: collage.undo, redo: collage.redo, remove: collage.removeLayer })
  useEffect(() => {
    keyboardRef.current = { undo: collage.undo, redo: collage.redo, remove: collage.removeLayer }
  })

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const isEditableTarget =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable
      if (isEditableTarget) return

      if (e.key === 'Escape') {
        setSelectedLayerId(null)
        return
      }

      const isModifier = e.metaKey || e.ctrlKey
      if (isModifier && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (e.shiftKey) keyboardRef.current.redo()
        else keyboardRef.current.undo()
        return
      }
      if (isModifier && e.key.toLowerCase() === 'y') {
        e.preventDefault()
        keyboardRef.current.redo()
        return
      }

      if (!selectedLayerId || isModifier) return

      const nudge = e.shiftKey ? 20 : 4
      const update = (updater: Parameters<typeof updateLayerTransform>[1]) => {
        e.preventDefault()
        updateLayerTransform(selectedLayerId, updater)
      }
      switch (e.key) {
        case 'ArrowUp':
          update((tr) => ({ ...tr, y: tr.y - nudge }))
          break
        case 'ArrowDown':
          update((tr) => ({ ...tr, y: tr.y + nudge }))
          break
        case 'ArrowLeft':
          update((tr) => ({ ...tr, x: tr.x - nudge }))
          break
        case 'ArrowRight':
          update((tr) => ({ ...tr, x: tr.x + nudge }))
          break
        case '+':
        case '=':
          update((tr) => ({ ...tr, scale: clampScale(tr.scale * 1.05) }))
          break
        case '-':
        case '_':
          update((tr) => ({ ...tr, scale: clampScale(tr.scale / 1.05) }))
          break
        case '[':
          update((tr) => ({ ...tr, rotation: normalizeRotation(tr.rotation - 5) }))
          break
        case ']':
          update((tr) => ({ ...tr, rotation: normalizeRotation(tr.rotation + 5) }))
          break
        // Solo Canc, NON Backspace: è troppo facile premerlo uscendo da un campo di testo.
        case 'Delete':
          e.preventDefault()
          keyboardRef.current.remove(selectedLayerId)
          break
        default:
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedLayerId, setSelectedLayerId, updateLayerTransform])

  // ─── Riepilogo e link ─────────────────────────────────────────────────────

  const shellFinish = useMemo(() => {
    if (!pricing) return null
    const modLevel = selections['livello-modifica']
    if (modLevel === 'solo-gameboy') return null
    const shellGroup = pricing.groups.find((g) => g.id === 'colore-scocca')
    if (!shellGroup) return null
    const selectedOpt = shellGroup.options.find((o) => o.id === selections['colore-scocca'])
    if (!selectedOpt?.color) return null
    return {
      label: tr(selectedOpt.label, selectedOpt.labelI18n),
      color: selectedOpt.color,
      translucent: selectedOpt.translucent,
    }
  }, [pricing, selections, tr])

  const configUrl = useMemo(
    () =>
      pricing
        ? buildConfigUrl({
            categorySlug,
            modelSlug,
            selections: compactSelections(pricing, selections),
            notes,
            orderCode,
          })
        : null,
    [pricing, categorySlug, modelSlug, selections, notes, orderCode],
  )

  // Il riepilogo a schermo è tradotto per il cliente; il testo inviato a
  // RetroAvia resta sempre in italiano, di proposito.
  const orderSummaryLines = useMemo(
    () => (pricing ? buildOrderSummary(pricing, selections, locale) : null),
    [pricing, selections, locale],
  )
  const effectiveSummaryNotes = useMemo(() => {
    const parts = [notes.trim()]
    if (isCase3d && layers.length > 0) {
      if (case3dMode === 'multicolor-4' && processedCase3d.palette.length > 0) {
        parts.push(
          `Palette Bambu A1 (max ${bambuMaxColors} colori): ${processedCase3d.palette.map((s) => `${s.hex.toUpperCase()} ${s.pct}%`).join(', ')}`,
        )
      } else if (case3dMode === 'incisione-svg') {
        parts.push(`Taglio/Incisione SVG (${svgEffect === 'rilievo' ? 'Rilievo' : 'Incavo'}) — file .SVG originale da allegare`)
      }
    }
    return parts.filter(Boolean).join('\n')
  }, [notes, isCase3d, layers.length, case3dMode, processedCase3d.palette, bambuMaxColors, svgEffect])

  const orderSummaryText = useMemo(
    () =>
      pricing
        ? formatOrderSummaryText(pricing, selections, effectiveSummaryNotes, {
            orderCode,
            configUrl: configUrl ?? undefined,
            contact,
          })
        : null,
    [pricing, selections, effectiveSummaryNotes, orderCode, configUrl, contact],
  )

  if (!category || !product) {
    return <NotFoundPage />
  }

  const printFileName = product.exportFileName.replace(/\.png$/, '-file-di-stampa.png')

  /**
   * Condivisione nativa: passa render, file di stampa e riepilogo
   * direttamente al foglio di condivisione del telefono.
   *
   * I browser (Safari in particolare) accettano la condivisione solo subito
   * dopo il tocco: se i file vanno prima generati, il tempo può scadere. In
   * quel caso i file restano pronti e al tocco successivo la condivisione
   * parte subito.
   */
  const handleShareRender = async () => {
    setIsSharing(true)
    setErrorMessage(null)
    try {
      const blob = await ensureRender('none')
      if (!blob) return
      const files = [{ blob, fileName: product.exportFileName }]
      try {
        files.push({ blob: await ensurePrintFile(), fileName: printFileName })
      } catch {
        // Il file di stampa è un di più: se non riesce si condivide il solo render.
      }
      const shareBody = [`${product.name} — ${SITE_NAME}`, orderSummaryText ?? ''].filter(Boolean).join('\n\n')
      const outcome = await shareImages({ files, title: `${product.name} — ${SITE_NAME}`, text: shareBody })

      if (outcome === 'shared') {
        playExportSuccess()
        setRequestSent(true)
        trackEvent('render_shared', { product: product.slug, category: product.categorySlug })
      } else if (outcome === 'blocked') {
        pushToast(t('sendPanel.shareReady'), 'success')
      } else if (outcome === 'error' || outcome === 'unsupported') {
        // Se la condivisione non riesce, il render viene comunque scaricato.
        await ensureRender('once')
        pushToast(t('sendPanel.shareFallback'), 'error')
      }
    } catch {
      showError(t('configuratorPage.errorExport'))
    } finally {
      setIsSharing(false)
    }
  }

  /**
   * Al clic su email, Instagram o WhatsApp: se c'è un collage, il render
   * aggiornato viene scaricato (una volta sola per versione), così il
   * cliente ha in mano esattamente il file da allegare. Il link si apre
   * comunque subito: il download parte in parallelo.
   */
  const handleBeforeSend = (channel: SendChannel) => {
    setRequestSent(true)
    if (layers.length > 0) {
      ensureRender('once').catch(() => showError(t('configuratorPage.errorExport')))
      pushToast(t('sendPanel.sentToastWithImage', { code: orderCode }), 'success')
    } else {
      pushToast(t('sendPanel.sentToastNoImage', { code: orderCode }), 'success')
    }
    trackEvent('send_clicked', { product: product.slug, category: product.categorySlug, channel })
  }

  const handleDownloadPrintFile = async () => {
    setIsGeneratingPrintFile(true)
    try {
      downloadBlob(await ensurePrintFile(), printFileName)
      trackEvent('print_file_downloaded', { product: product.slug, category: product.categorySlug })
    } catch {
      showError(t('configuratorPage.errorExport'))
    } finally {
      setIsGeneratingPrintFile(false)
    }
  }

  const handleGenerateQuoteCard = async () => {
    if (!pricing) return
    setIsGeneratingQuoteCard(true)
    setErrorMessage(null)
    try {
      const renderBlob = await ensureRender('none')
      if (!renderBlob) return
      const blob = await renderQuoteCard({
        product,
        renderBlob,
        // Il biglietto è indirizzato a RetroAvia: sempre in italiano, come il testo del messaggio.
        summaryLines: buildOrderSummary(pricing, selections),
        basePrice: pricing.basePrice,
        baseLabel: pricing.baseLabel,
        showBaseLine: hasBaseLine(pricing),
        total: total ?? pricing.basePrice,
        notes,
        orderCode,
      })
      downloadBlob(blob, product.exportFileName.replace(/\.png$/, '-preventivo-instagram.png'))
      playExportSuccess()
      trackEvent('quote_card_generated', { product: product.slug, category: product.categorySlug })
    } catch {
      showError(t('configuratorPage.errorQuoteCard'))
    } finally {
      setIsGeneratingQuoteCard(false)
    }
  }

  return (
    <div className={`mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-14 ${pricing ? 'pb-28 lg:pb-14' : ''}`}>
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
      <input
        ref={addFileInputRef}
        type="file"
        accept={product.allowSvgCut ? 'image/png,image/jpeg,image/webp,image/svg+xml,.svg' : 'image/png,image/jpeg,image/webp'}
        multiple
        onChange={handleAddFileInputChange}
        className="hidden"
      />
      <input
        ref={replaceFileInputRef}
        type="file"
        accept={product.allowSvgCut ? 'image/png,image/jpeg,image/webp,image/svg+xml,.svg' : 'image/png,image/jpeg,image/webp'}
        onChange={handleReplaceFileInputChange}
        className="hidden"
      />

      <div className="mb-4 flex items-center justify-between">
        <Link
          to={`/${category.slug}`}
          onClick={() => playBack()}
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-1.5 text-sm font-medium text-ink-muted transition-colors hover:border-primary/60 hover:text-ink"
        >
          <span aria-hidden="true">←</span>
          {t('categoryPage.back')}
        </Link>
        <nav aria-label={t('categoryPage.breadcrumbAria')} className="text-sm text-ink-muted">
          <Link to="/" className="transition-colors hover:text-accent">
            {t('categoryPage.breadcrumbHome')}
          </Link>
          <span className="mx-2" aria-hidden="true">
            /
          </span>
          <Link to={`/${category.slug}`} className="transition-colors hover:text-accent">
            {tr(category.name, category.nameI18n)}
          </Link>
          <span className="mx-2" aria-hidden="true">
            /
          </span>
          <span className="text-ink">{product.name}</span>
        </nav>
      </div>

      <div className="max-w-2xl">
        <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{product.name}</h1>
        <p className="mt-2 text-sm text-ink-muted sm:mt-3 sm:text-base">
          {tr(product.description, product.descriptionI18n)}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {(() => {
          const siblings = getProductsByCategory(category.slug)
          if (siblings.length <= 1) return null
          return (
            <>
              <span className="text-xs font-medium text-ink-muted">{t('configuratorPage.switchModel')}</span>
              {siblings.map((sibling) => {
                const isCurrent = sibling.slug === product.slug
                return (
                  <Link
                    key={sibling.slug}
                    to={`/${sibling.categorySlug}/${sibling.slug}`}
                    onClick={() => !isCurrent && playBack()}
                    aria-current={isCurrent ? 'page' : undefined}
                    className={
                      isCurrent
                        ? 'inline-flex items-center gap-2 rounded-full border border-accent/60 bg-accent/15 px-3 py-1 text-xs font-semibold text-ink shadow-sm'
                        : 'inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-ink-muted transition-colors hover:border-primary/60 hover:text-ink'
                    }
                  >
                    <img
                      src={sibling.thumbnail}
                      alt=""
                      width={16}
                      height={16}
                      className="h-4 w-4 rounded-sm object-contain"
                    />
                    <span>{sibling.name}</span>
                  </Link>
                )
              })}
            </>
          )
        })()}
        <button
          type="button"
          onClick={handleInspireMe}
          className="inline-flex items-center gap-1.5 rounded-full border border-accent/50 bg-accent/10 px-3 py-1 text-xs font-semibold text-accent transition-colors hover:border-accent hover:bg-accent/20"
        >
          <Sparkles className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
          <span>{t('configuratorPage.inspireMe')}</span>
        </button>
        <button
          type="button"
          onClick={() => setTourOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-ink-muted transition-colors hover:border-accent hover:text-ink"
        >
          <HelpCircle className="h-3.5 w-3.5 text-accent" strokeWidth={2} aria-hidden="true" />
          <span>{t('configuratorPage.guideBtn')}</span>
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-8 sm:mt-10 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* Su computer l'anteprima resta visibile mentre si scorrono gli strumenti. */}
        <div className="mx-auto w-full max-w-xl lg:sticky lg:top-20 lg:mx-0 lg:max-w-none lg:self-start">
          <ConfiguratorCanvas
            product={product}
            baseImageEl={baseImageEl}
            baseImageFailed={baseImageFailed}
            overlayImageEl={overlayImageEl}
            shadingImageEl={shadingImageEl}
            layers={layers}
            selectedLayerId={selectedLayerId}
            onSelectLayer={setSelectedLayerId}
            onUpdateLayerTransform={updateLayerTransform}
            showGrid={showGrid}
            debugCoordinates={debugCoordinates}
            errorMessage={errorMessage}
            onFilesSelected={handleAddImageFiles}
            onRequestUpload={openAddFilePicker}
            previewOriginal={previewOriginal}
            shellFinish={shellFinish}
            baseTintColor={baseTintColor}
            processedLayerSources={isCase3d ? processedCase3d.sources : undefined}
            skipLayerCssFilter={isCase3d}
          />
        </div>

        <div className="flex flex-col gap-8">
          <Toolbar
            layers={layers}
            selectedLayerId={selectedLayerId}
            selectedTransform={selectedLayer?.transform ?? null}
            selectedCoverScale={selectedLayer ? collage.coverScaleOf(selectedLayer) : null}
            selectedAdjustments={selectedLayer?.adjustments ?? null}
            selectedTextMeta={selectedLayer?.textMeta ?? null}
            onSelectLayer={setSelectedLayerId}
            onRemoveLayer={collage.removeLayer}
            onScaleChange={handleScaleChange}
            onRotationChange={handleRotationChange}
            onQuickRotate={handleQuickRotate}
            onCenterAndFit={() => selectedLayerId && collage.fitLayer(selectedLayerId, true)}
            onReset={() => selectedLayerId && collage.fitLayer(selectedLayerId, false)}
            onRequestAddImage={openAddFilePicker}
            onRequestReplaceSelected={openReplacePicker}
            onDuplicateSelected={handleDuplicateLayer}
            onMoveLayerForward={() => selectedLayerId && collage.moveLayer(selectedLayerId, 'forward')}
            onMoveLayerBackward={() => selectedLayerId && collage.moveLayer(selectedLayerId, 'backward')}
            onUpdateAdjustments={handleUpdateAdjustments}
            onLoadPreset={handleLoadPreset}
            onAddTextLayer={handleAddTextLayer}
            onUpdateTextLayer={handleUpdateTextLayer}
            onUndo={collage.undo}
            onRedo={collage.redo}
            canUndo={collage.canUndo}
            canRedo={collage.canRedo}
            showGrid={showGrid}
            onToggleGrid={setShowGrid}
            previewOriginal={previewOriginal}
            onTogglePreviewOriginal={() => setPreviewOriginal((current) => !current)}
            maxLayers={MAX_LAYERS}
            case3dControls={
              isCase3d
                ? {
                    mode: case3dMode,
                    onModeChange: (mode) => order.selectOption('tecnica-stampa', mode),
                    maxColors: bambuMaxColors,
                    onMaxColorsChange: setBambuMaxColors,
                    palette: processedCase3d.palette,
                    svgEffect,
                    onSvgEffectChange: (fx) => order.selectOption('stile-svg', fx),
                    onLoadSvgPreset: handleLoadSvgPreset,
                    caseDimensionsMm: product.caseDimensionsMm,
                  }
                : undefined
            }
          />
        </div>
      </div>

      {/* Avviso quando si è arrivati da un link di configurazione. */}
      {order.fromSharedLink && (
        <div className="mt-8 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl border border-accent/30 bg-accent/10 px-4 py-3 text-sm text-ink">
          <Link2 className="h-4 w-4 text-accent" strokeWidth={1.75} aria-hidden="true" />
          {t('configuratorPage.sharedConfigNotice')}
          <span className="font-mono text-xs font-bold text-accent">{orderCode}</span>
        </div>
      )}

      {pricing && (
        <div className="mt-8">
          <PricingPanel
            pricing={pricing}
            selections={selections}
            onSelect={order.selectOption}
            notes={notes}
            onNotesChange={order.setNotes}
            draftRestored={order.draftRestored}
            onDiscardDraft={order.discardDraft}
          />
        </div>
      )}

      {(pricing || layers.length > 0) && (
        <div className="mx-auto mt-8 max-w-2xl">
          <SendPanel
            productName={product.name}
            hasImage={layers.length > 0}
            hasCurrentRender={currentRender?.downloaded === true}
            isExporting={isExporting}
            onGenerate={handleExport}
            onDownloadPrintFile={handleDownloadPrintFile}
            isGeneratingPrintFile={isGeneratingPrintFile}
            baseLine={
              pricing && hasBaseLine(pricing)
                ? { label: tr(pricing.baseLabel, pricing.baseLabelI18n), price: pricing.basePrice }
                : null
            }
            orderSummaryLines={orderSummaryLines}
            total={total}
            notes={notes}
            orderSummaryText={orderSummaryText}
            onGenerateQuoteCard={handleGenerateQuoteCard}
            isGeneratingQuoteCard={isGeneratingQuoteCard}
            orderCode={pricing ? orderCode : null}
            configUrl={configUrl}
            contact={contact}
            onContactChange={order.setContact}
            rightsAccepted={rightsAccepted}
            onRightsAcceptedChange={setRightsAccepted}
            canShareRender={canShareRender}
            onShareRender={handleShareRender}
            isSharing={isSharing}
            svgAttachReminder={isCase3d && case3dMode === 'incisione-svg' && layers.length > 0}
            onBeforeSend={handleBeforeSend}
          />
        </div>
      )}

      {/* La barra del totale si nasconde mentre si modifica un'immagine: su
          telefono copriva proprio la parte bassa dell'anteprima. */}
      {pricing && total !== null && selectedLayerId === null && (
        <StickyTotalBar
          total={total}
          onJumpToOptions={() =>
            document.getElementById('opzioni-e-prezzo')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }
        />
      )}
      <GuidedTour
        open={tourOpen}
        hasPricing={Boolean(pricing)}
        onClose={() => setTourOpen(false)}
        onTryInspire={handleInspireMe}
        onJumpToOptions={() =>
          document.getElementById('opzioni-e-prezzo')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
      />
    </div>
  )
}
