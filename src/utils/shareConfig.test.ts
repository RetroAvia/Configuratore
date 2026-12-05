import { describe, expect, it } from 'vitest'
import { buildConfigUrl, decodeConfig, encodeConfig, generateOrderCode, isValidOrderCode } from './shareConfig'
import type { SharedConfig } from './shareConfig'

/**
 * Il link di configurazione è ciò che permette a RetroAvia di riaprire il
 * preventivo di un cliente invece di ricostruirlo a mano: se la codifica si
 * rompe, si rompe il canale di richiesta. Questi test coprono il giro
 * completo, i caratteri accentati, i link manomessi e il codice richiesta.
 */

const config: SharedConfig = {
  categorySlug: 'console',
  modelSlug: 'gba-sp',
  selections: {
    'livello-modifica': 'scocca-personalizzata',
    display: 'ips-v3',
    'colore-scocca': 'clear-purple',
  },
  notes: 'Vorrei il logo più in alto, grazie! àèìòù €',
  orderCode: 'RA-0923-7F3K',
}

describe('codifica e decodifica', () => {
  it('sopravvive al giro completo, accenti compresi', () => {
    expect(decodeConfig(encodeConfig(config))).toEqual(config)
  })

  it('produce una stringa sicura da mettere in un indirizzo web', () => {
    const encoded = encodeConfig(config)
    // Niente +, / o = : alcuni client di messaggistica li interpretano male
    // quando accorciano o incollano un link.
    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/)
  })

  it('omette le parti vuote per non allungare il link', () => {
    const minimal: SharedConfig = { categorySlug: 'orologi', modelSlug: 'casio-f91w', selections: {}, notes: '' }
    expect(encodeConfig(minimal).length).toBeLessThan(encodeConfig(config).length)
    expect(encodeConfig(minimal).length).toBeLessThan(60)

    const decoded = decodeConfig(encodeConfig(minimal))
    expect(decoded?.notes).toBe('')
    expect(decoded?.selections).toEqual({})
    expect(decoded?.orderCode).toBeUndefined()
  })

  it('i dati di contatto dei link vecchi vengono ignorati', () => {
    // Link generato dalla versione precedente, che includeva nome ed email.
    const legacy = btoa(
      JSON.stringify({ v: 1, p: 'console/gba-sp', s: { display: 'ips-v3' }, c: { n: 'Mario', e: 'mario@esempio.it' } }),
    )
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '')
    const decoded = decodeConfig(legacy)
    expect(decoded?.selections).toEqual({ display: 'ips-v3' })
    expect(JSON.stringify(decoded)).not.toContain('mario')
  })

  it('un link manomesso viene ignorato invece di rompere la pagina', () => {
    expect(decodeConfig(null)).toBeNull()
    expect(decodeConfig('')).toBeNull()
    expect(decodeConfig('!!!non-valido!!!')).toBeNull()
    expect(decodeConfig('aGVsbG8')).toBeNull() // base64 valido, ma non è una configurazione
    expect(decodeConfig(encodeConfig(config).slice(0, 20))).toBeNull()
  })

  it('un codice richiesta non valido non viene accettato dal link', () => {
    const tampered = { ...config, orderCode: '<script>' }
    expect(decodeConfig(encodeConfig(tampered))?.orderCode).toBeUndefined()
  })

  it('costruisce un indirizzo completo che punta al prodotto giusto', () => {
    const url = buildConfigUrl(config)
    expect(url).toContain('/console/gba-sp?c=')
    expect(() => new URL(url)).not.toThrow()

    const param = new URL(url).searchParams.get('c')
    expect(decodeConfig(param)).toEqual(config)
  })
})

describe('codice richiesta', () => {
  it('contiene mese e giorno di creazione', () => {
    const code = generateOrderCode(new Date(2026, 8, 23), () => 0)
    expect(code).toBe('RA-0923-2222')
  })

  it('ha un formato leggibile e senza caratteri ambigui', () => {
    const code = generateOrderCode()
    expect(code).toMatch(/^RA-\d{4}-[23456789ABCDEFGHJKMNPQRSTVWXYZ]{4}$/)
    expect(isValidOrderCode(code)).toBe(true)
  })

  it('due richieste diverse ricevono codici diversi', () => {
    // Prima il codice dipendeva solo dalle opzioni: due clienti con lo stesso
    // Casio di serie ricevevano lo stesso codice.
    const codes = new Set<string>()
    for (let i = 0; i < 2000; i++) codes.add(generateOrderCode(new Date(2026, 8, 23)))
    expect(codes.size).toBeGreaterThan(1990)
  })

  it('riconosce anche i codici delle versioni precedenti', () => {
    expect(isValidOrderCode('RA-7F3KQ')).toBe(true)
    expect(isValidOrderCode('RA-0923-7F3K')).toBe(true)
    expect(isValidOrderCode('RA-0923-7F3')).toBe(false)
    expect(isValidOrderCode('ciao')).toBe(false)
  })
})
