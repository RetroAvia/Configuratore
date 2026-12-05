import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { ProductPricing } from '../types/product'
import type { ContactInfo } from '../types/order'
import { EMPTY_CONTACT } from '../types/order'
import type { PricingSelections } from '../utils/pricing'
import { getDefaultSelections, resolveSelections, sanitizeSelections } from '../utils/pricing'
import { clearPricingDraft, readPricingDraft, savePricingDraft } from '../utils/pricingStorage'
import { CONFIG_PARAM, decodeConfig, generateOrderCode } from '../utils/shareConfig'
import { trackEvent } from '../utils/analytics'

/**
 * Stato della richiesta (tutto tranne le immagini): scelte del pannello
 * Opzioni e Prezzo, note, contatti e codice richiesta.
 *
 * All'apertura di un prodotto le scelte vengono ripristinate in quest'ordine:
 *
 *  1. LINK CONDIVISO (`?c=…`): una configurazione precisa, mandata da un
 *     cliente o rimandata indietro corretta da RetroAvia. Vince su tutto.
 *  2. BOZZA LOCALE: le scelte fatte in una visita precedente su questo
 *     dispositivo (salvate in automatico, mai le immagini).
 *  3. VALORI DI DEFAULT.
 *
 * In tutti i casi le selezioni passano da `sanitizeSelections`: né una bozza
 * vecchia né un link manomesso possono portare a uno stato incoerente.
 */
export function useOrderDraft(pricing: ProductPricing | undefined, categorySlug: string, modelSlug: string) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [selections, setSelections] = useState<PricingSelections>({})
  const [notes, setNotes] = useState('')
  const [contact, setContact] = useState<ContactInfo>(EMPTY_CONTACT)
  const [orderCode, setOrderCode] = useState(() => generateOrderCode())
  const [draftRestored, setDraftRestored] = useState(false)
  /** True quando le scelte correnti arrivano da un link di configurazione condiviso. */
  const [fromSharedLink, setFromSharedLink] = useState(false)

  useEffect(() => {
    if (!pricing) {
      setSelections({})
      setNotes('')
      setContact(EMPTY_CONTACT)
      setDraftRestored(false)
      setFromSharedLink(false)
      return
    }

    const draft = readPricingDraft(categorySlug, modelSlug)
    const shared = decodeConfig(searchParams.get(CONFIG_PARAM))

    if (shared && shared.categorySlug === categorySlug && shared.modelSlug === modelSlug) {
      setSelections(sanitizeSelections(pricing, shared.selections))
      setNotes(shared.notes)
      // I contatti non viaggiano più nel link: restano quelli salvati su questo dispositivo.
      setContact(draft?.contact ?? EMPTY_CONTACT)
      setOrderCode(shared.orderCode ?? generateOrderCode())
      setDraftRestored(false)
      setFromSharedLink(true)
      trackEvent('config_link_opened', { product: modelSlug, category: categorySlug })

      // Il parametro viene tolto dall'indirizzo una volta applicato, senza
      // aggiungere un passo alla cronologia: ricaricando la pagina valgono le
      // modifiche fatte nel frattempo (salvate in bozza), non di nuovo il link.
      const remaining = new URLSearchParams(searchParams)
      remaining.delete(CONFIG_PARAM)
      setSearchParams(remaining, { replace: true })
      return
    }

    if (draft) {
      setSelections(sanitizeSelections(pricing, draft.selections))
      setNotes(draft.notes)
      setContact(draft.contact)
      setOrderCode(draft.orderCode ?? generateOrderCode())
      setDraftRestored(true)
      setFromSharedLink(false)
      return
    }

    setSelections(getDefaultSelections(pricing))
    setNotes('')
    setContact(EMPTY_CONTACT)
    setOrderCode(generateOrderCode())
    setDraftRestored(false)
    setFromSharedLink(false)
    // `searchParams` è escluso di proposito: il ripristino da link avviene una
    // sola volta all'apertura del prodotto, non a ogni cambio della query
    // string (altrimenti riscriverebbe le scelte mentre l'utente le modifica).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pricing, categorySlug, modelSlug])

  // Salvataggio automatico con un piccolo ritardo, per non scrivere a ogni carattere delle note.
  useEffect(() => {
    if (!pricing) return
    const timeout = setTimeout(() => {
      savePricingDraft(categorySlug, modelSlug, selections, notes, contact, orderCode)
    }, 400)
    return () => clearTimeout(timeout)
  }, [pricing, categorySlug, modelSlug, selections, notes, contact, orderCode])

  /** Seleziona un'opzione rendendo subito coerenti le scelte (mai una combinazione impossibile salvata o condivisa). */
  const selectOption = useCallback(
    (groupId: string, optionId: string) => {
      setSelections((current) => {
        const next = { ...current, [groupId]: optionId }
        return pricing ? resolveSelections(pricing, next) : next
      })
    },
    [pricing],
  )

  /** Ricomincia da zero: opzioni di default, note vuote e un nuovo codice richiesta (i contatti restano). */
  const discardDraft = useCallback(() => {
    if (!pricing) return
    clearPricingDraft(categorySlug, modelSlug)
    setSelections(getDefaultSelections(pricing))
    setNotes('')
    setOrderCode(generateOrderCode())
    setDraftRestored(false)
    setFromSharedLink(false)
  }, [pricing, categorySlug, modelSlug])

  return {
    selections,
    selectOption,
    notes,
    setNotes,
    contact,
    setContact,
    orderCode,
    draftRestored,
    fromSharedLink,
    discardDraft,
  }
}
