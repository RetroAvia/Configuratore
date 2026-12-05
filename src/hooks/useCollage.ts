import { useCallback, useEffect, useRef, useState } from 'react'
import type { ClipShape } from '../types/product'
import type { ImageLayer, LayerAdjustments, LoadedUserImage, TextLayerMeta } from '../types/layers'
import { DEFAULT_ADJUSTMENTS, sameAdjustments } from '../types/layers'
import type { ImageTransform } from './useImageTransform'
import { clampScale, computeAdditionalLayerTransform, computeCoverTransform, getCoverScale } from './useImageTransform'
import { getClipAreaBounds, getClipAreaCenter } from '../utils/clipShapes'

/** Numero massimo di immagini nel collage. */
export const MAX_LAYERS = 6

/** Passi di annullamento conservati. */
const MAX_HISTORY = 40

/**
 * Pausa (ms) dopo la quale una modifica diventa un passo di annullamento.
 * Un trascinamento o un pizzico sono fatti di decine di aggiornamenti al
 * secondo: raggruppandoli, ognuno diventa UN solo passo.
 */
const HISTORY_SETTLE_MS = 450

interface History {
  /** Stati precedenti, dal più vecchio al più recente. */
  past: ImageLayer[][]
  /** Ultimo stato registrato nella cronologia. Se `layers` è diverso, c'è una modifica in corso non ancora registrata. */
  committed: ImageLayer[]
  /** Stati annullati, riapplicabili con Ripeti (il primo è il più vicino). */
  future: ImageLayer[][]
}

let layerIdCounter = 0
function createLayerId(): string {
  layerIdCounter += 1
  return `layer-${Date.now()}-${layerIdCounter}`
}

const EMPTY_LAYERS: ImageLayer[] = []

/**
 * Stato del collage: strati, selezione, cronologia annulla/ripeti e ciclo di
 * vita degli URL delle immagini.
 *
 * Cronologia. Ogni modifica diventa un passo dopo `HISTORY_SETTLE_MS` di
 * quiete. La versione precedente calcolava il passo dentro l'updater di
 * `setHistory` leggendo un ref che nel frattempo era già stato aggiornato:
 * il confronto risultava sempre "nessuna modifica" e i passi andavano persi,
 * tanto che il primo Annulla cancellava l'intera immagine. Qui lo stato
 * registrato vive nello stesso oggetto della cronologia e ogni aggiornamento
 * è una funzione pura del valore precedente.
 *
 * URL delle immagini. Un URL `blob:` revocato non si può più mostrare in un
 * nuovo `<img>`: revocarlo alla rimozione di uno strato rendeva invisibile
 * lo stesso strato riportato indietro con Annulla (pur restando presente nel
 * render). Ora gli URL vengono rilasciati tutti insieme solo quando il
 * collage viene azzerato (cambio prodotto) o la pagina viene chiusa: fino ad
 * allora la cronologia potrebbe ancora averne bisogno.
 */
function sameTransform(a: ImageTransform, b: ImageTransform): boolean {
  return a.x === b.x && a.y === b.y && a.scale === b.scale && a.rotation === b.rotation
}

export function useCollage(resetKey: string, clipArea: ClipShape) {
  const [layers, setLayers] = useState<ImageLayer[]>(EMPTY_LAYERS)
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null)
  const [history, setHistory] = useState<History>({ past: [], committed: EMPTY_LAYERS, future: [] })

  /** Tutti gli URL creati per questo collage, da rilasciare al reset o alla chiusura. */
  const ownedUrlsRef = useRef(new Set<string>())
  /** Numero di strati presenti più quelli in fase di caricamento: impedisce di superare il limite con caricamenti ravvicinati. */
  const layerCountRef = useRef(0)
  const pendingLoadsRef = useRef(0)
  /** Cambia a ogni reset: i caricamenti iniziati prima vengono riconosciuti come vecchi e scartati. */
  const generationRef = useRef(0)
  /** True dopo la chiusura della pagina: le immagini che finiscono di caricarsi dopo vengono scartate. */
  const disposedRef = useRef(false)

  const releaseAllUrls = useCallback(() => {
    ownedUrlsRef.current.forEach((url) => URL.revokeObjectURL(url))
    ownedUrlsRef.current.clear()
  }, [])

  // Azzeramento a ogni cambio di prodotto.
  useEffect(() => {
    releaseAllUrls()
    generationRef.current += 1
    pendingLoadsRef.current = 0
    layerCountRef.current = 0
    setLayers(EMPTY_LAYERS)
    setSelectedLayerId(null)
    setHistory({ past: [], committed: EMPTY_LAYERS, future: [] })
  }, [resetKey, releaseAllUrls])

  // Rilascio finale alla chiusura della pagina. Anche la "generazione" cambia:
  // un caricamento che finisce dopo l'uscita non viene adottato (e il suo URL
  // viene rilasciato subito invece di restare appeso in memoria).
  useEffect(() => {
    disposedRef.current = false
    return () => {
      disposedRef.current = true
      generationRef.current += 1
      releaseAllUrls()
    }
  }, [releaseAllUrls])

  // Il contatore segue sempre il numero reale di strati.
  useEffect(() => {
    layerCountRef.current = layers.length
  }, [layers])

  // Registrazione dei passi di annullamento.
  useEffect(() => {
    if (layers === history.committed) return
    const timer = setTimeout(() => {
      setHistory((current) =>
        current.committed === layers
          ? current
          : { past: [...current.past, current.committed].slice(-MAX_HISTORY), committed: layers, future: [] },
      )
    }, HISTORY_SETTLE_MS)
    return () => clearTimeout(timer)
  }, [layers, history.committed])

  const hasPendingChange = layers !== history.committed
  const canUndo = hasPendingChange || history.past.length > 0
  const canRedo = !hasPendingChange && history.future.length > 0

  const applyHistoryState = (target: ImageLayer[], nextHistory: History) => {
    setHistory(nextHistory)
    setLayers(target)
    layerCountRef.current = target.length
    setSelectedLayerId((current) => (current && target.some((layer) => layer.id === current) ? current : null))
  }

  const undo = () => {
    if (hasPendingChange) {
      // Modifica in corso non ancora registrata: si torna all'ultimo stato
      // registrato. La modifica ha aperto un ramo nuovo, quindi i vecchi passi
      // da ripetere non valgono più: resta ripetibile solo lei.
      applyHistoryState(history.committed, {
        past: history.past,
        committed: history.committed,
        future: [layers],
      })
      return
    }
    const previous = history.past[history.past.length - 1]
    if (!previous) return
    applyHistoryState(previous, {
      past: history.past.slice(0, -1),
      committed: previous,
      future: [layers, ...history.future].slice(0, MAX_HISTORY),
    })
  }

  const redo = () => {
    if (hasPendingChange) return
    const [next, ...rest] = history.future
    if (!next) return
    applyHistoryState(next, {
      past: [...history.past, layers].slice(-MAX_HISTORY),
      committed: next,
      future: rest,
    })
  }

  /** Posti ancora liberi, contando anche i caricamenti in corso. */
  const availableSlots = () => MAX_LAYERS - layerCountRef.current - pendingLoadsRef.current

  /** Registra un'immagine caricata: il suo URL verrà rilasciato insieme al collage. */
  const adoptImage = (image: LoadedUserImage) => {
    ownedUrlsRef.current.add(image.key)
  }

  /**
   * Prenota un posto per un'immagine in caricamento e restituisce la funzione
   * che la aggiunge a caricamento finito (oppure `null` se non c'è posto).
   * Il PRIMO strato copre tutta l'area; i successivi partono più piccoli e
   * sfalsati per restare visibili e liberi da trascinare.
   */
  const reserveSlot = () => {
    if (availableSlots() <= 0) return null
    pendingLoadsRef.current += 1
    const generation = generationRef.current
    let settled = false

    const release = () => {
      if (settled) return false
      settled = true
      if (generationRef.current === generation) pendingLoadsRef.current = Math.max(0, pendingLoadsRef.current - 1)
      return generationRef.current === generation
    }

    return {
      /** Aggiunge l'immagine; se nel frattempo il collage è stato azzerato, la scarta. */
      add(image: LoadedUserImage, options?: { textMeta?: TextLayerMeta }) {
        const current = release()
        if (!current) {
          URL.revokeObjectURL(image.key)
          return null
        }
        adoptImage(image)
        const index = layerCountRef.current
        let transform: ImageTransform
        if (options?.textMeta) {
          const center = getClipAreaCenter(clipArea)
          const bounds = getClipAreaBounds(clipArea)
          const fitScale = Math.min(
            (bounds.width * 0.78) / Math.max(1, image.width),
            (bounds.height * 0.42) / Math.max(1, image.height),
          )
          transform = {
            x: center.x,
            y: center.y,
            scale: clampScale(fitScale),
            rotation: 0,
          }
        } else {
          transform =
            index === 0
              ? computeCoverTransform(clipArea, image.width, image.height)
              : computeAdditionalLayerTransform(clipArea, image.width, image.height, index)
        }
        const layer: ImageLayer = {
          id: createLayerId(),
          image,
          transform,
          ...(options?.textMeta ? { textMeta: options.textMeta } : {}),
        }
        layerCountRef.current += 1
        setLayers((existing) => (existing.length >= MAX_LAYERS ? existing : [...existing, layer]))
        setSelectedLayerId(layer.id)
        return layer
      },
      /** Libera il posto prenotato (file non valido). */
      cancel() {
        release()
      },
    }
  }

  /**
   * Sostituisce la foto di uno strato mantenendone posizione, rotazione e
   * ingombro. Restituisce false (e rilascia l'immagine) se la pagina è già
   * stata chiusa o lo strato non esiste più.
   */
  const replaceImage = (id: string, image: LoadedUserImage) => {
    if (disposedRef.current || !layers.some((layer) => layer.id === id)) {
      URL.revokeObjectURL(image.key)
      return false
    }
    adoptImage(image)
    setLayers((current) => {
      if (!current.some((layer) => layer.id === id)) return current
      return current.map((layer) => {
        if (layer.id !== id) return layer
        const previousFootprint = Math.max(layer.image.width, layer.image.height) * layer.transform.scale
        return {
          ...layer,
          image,
          transform: { ...layer.transform, scale: clampScale(previousFootprint / Math.max(image.width, image.height)) },
        }
      })
    })
    return true
  }

  const removeLayer = (id: string) => {
    const next = layers.filter((layer) => layer.id !== id)
    layerCountRef.current = next.length
    setLayers(next)
    setSelectedLayerId((current) => (current === id ? (next[next.length - 1]?.id ?? null) : current))
  }

  /**
   * Duplica uno strato. La copia riusa la stessa immagine già decodificata:
   * prima veniva ridisegnata su un canvas grande quanto la foto, cosa che su
   * iPhone falliva oltre i 16,7 megapixel. Condividere l'URL ora è sicuro
   * perché gli URL non vengono più revocati alla rimozione di uno strato.
   */
  const duplicateLayer = (id: string) => {
    const source = layers.find((layer) => layer.id === id)
    if (!source || availableSlots() <= 0) return null
    const offset = 28
    const copy: ImageLayer = {
      id: createLayerId(),
      image: source.image,
      transform: { ...source.transform, x: source.transform.x + offset, y: source.transform.y + offset },
      ...(source.adjustments ? { adjustments: { ...source.adjustments } } : {}),
      ...(source.textMeta ? { textMeta: { ...source.textMeta } } : {}),
    }
    layerCountRef.current += 1
    setLayers((current) => (current.length >= MAX_LAYERS ? current : [...current, copy]))
    setSelectedLayerId(copy.id)
    return copy
  }

  /** Porta uno strato avanti o indietro: l'ordine dell'array è l'ordine di disegno (l'ultimo sta sopra). */
  const moveLayer = (id: string, direction: 'forward' | 'backward') => {
    setLayers((current) => {
      const index = current.findIndex((layer) => layer.id === id)
      const target = direction === 'forward' ? index + 1 : index - 1
      if (index === -1 || target < 0 || target >= current.length) return current
      const next = [...current]
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  /**
   * Aggiornamento funzionale della trasformazione di uno strato (drag,
   * pizzico, slider, tastiera). Se non cambia nulla (zoom già al limite,
   * "Centra" su uno strato già centrato) il collage resta lo stesso: niente
   * passo di annullamento a vuoto e il render già pronto resta valido.
   */
  const updateLayerTransform = useCallback((id: string, updater: (transform: ImageTransform) => ImageTransform) => {
    setLayers((current) => {
      let changed = false
      const next = current.map((layer) => {
        if (layer.id !== id) return layer
        const transform = updater(layer.transform)
        if (sameTransform(transform, layer.transform)) return layer
        changed = true
        return { ...layer, transform }
      })
      return changed ? next : current
    })
  }, [])

  /** Aggiorna luminosità, contrasto, saturazione o specchiatura di uno strato senza distruggere l'immagine. */
  const updateLayerAdjustments = useCallback(
    (id: string, updater: (adjustments: LayerAdjustments) => LayerAdjustments) => {
      setLayers((current) => {
        let changed = false
        const next = current.map((layer) => {
          if (layer.id !== id) return layer
          const prev = layer.adjustments ?? DEFAULT_ADJUSTMENTS
          const adjustments = updater(prev)
          if (sameAdjustments(adjustments, prev)) return layer
          changed = true
          return { ...layer, adjustments }
        })
        return changed ? next : current
      })
    },
    [],
  )

  /** Aggiorna contenuto e stile di uno strato di testo mantenendone la posizione. */
  const updateTextLayer = useCallback((id: string, image: LoadedUserImage, textMeta: TextLayerMeta) => {
    if (disposedRef.current) {
      URL.revokeObjectURL(image.key)
      return false
    }
    adoptImage(image)
    setLayers((current) => {
      if (!current.some((layer) => layer.id === id)) return current
      return current.map((layer) => (layer.id === id ? { ...layer, image, textMeta } : layer))
    })
    return true
  }, [])

  /** Riempie l'area con lo strato, mantenendo (o azzerando) la rotazione. */
  const fitLayer = (id: string, keepRotation: boolean) => {
    const layer = layers.find((candidate) => candidate.id === id)
    if (!layer) return
    const rotation = keepRotation ? layer.transform.rotation : 0
    const transform = computeCoverTransform(clipArea, layer.image.width, layer.image.height, rotation)
    updateLayerTransform(id, () => transform)
  }

  /** Scala che copre esattamente l'area per lo strato indicato: il riferimento del "100%" mostrato all'utente. */
  const coverScaleOf = (layer: ImageLayer) => getCoverScale(clipArea, layer.image.width, layer.image.height, 0)

  return {
    layers,
    selectedLayerId,
    setSelectedLayerId,
    canUndo,
    canRedo,
    undo,
    redo,
    availableSlots,
    reserveSlot,
    replaceImage,
    removeLayer,
    duplicateLayer,
    moveLayer,
    updateLayerTransform,
    updateLayerAdjustments,
    updateTextLayer,
    fitLayer,
    coverScaleOf,
  }
}
