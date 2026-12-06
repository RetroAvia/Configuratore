import type { Localized } from '../i18n/locale'

export interface HowItWorksStep {
  icon: string
  title: string
  description: string
  titleI18n?: Localized
  descriptionI18n?: Localized
}

/**
 * I passaggi mostrati in home per spiegare il processo, dalla
 * personalizzazione alla consegna. Se il processo reale cambia (tempi,
 * canali di contatto, step aggiuntivi), aggiorna solo questo array.
 */
export const howItWorksSteps: HowItWorksStep[] = [
  {
    icon: '🎨',
    title: 'Sperimenta in 2D',
    description:
      'Scegli il modello, carica una tua immagine nel sandbox (o usa un esempio) e posizionala, ruotala e regolala al millimetro.',
    titleI18n: { en: 'Experiment in 2D', es: 'Experimenta en 2D', fr: 'Expérimentez en 2D' },
    descriptionI18n: {
      en: 'Pick a model, upload your own artwork (or test a demo preset) and scale, rotate and align it live.',
      es: 'Elige un modelo, sube tu imagen (o prueba un ejemplo) y ajústala en tiempo real.',
      fr: 'Choisissez un modèle, importez votre image (ou un exemple) et ajustez-la en direct.',
    },
  },
  {
    icon: '🖼️',
    title: 'Esplora opzioni & 3D',
    description:
      'Seleziona scocca, box 3D o display IPS per vedere la stima indicativa dei componenti e ruota l’anteprima 3D.',
    titleI18n: { en: 'Explore options & 3D', es: 'Explora opciones y 3D', fr: 'Options et aperçu 3D' },
    descriptionI18n: {
      en: 'Pick shell colors, 3D box or IPS mods to see an indicative parts estimate and inspect in 3D.',
      es: 'Elige carcasa, caja 3D o pantalla IPS para ver la estimación orientativa de piezas.',
      fr: 'Choisissez coque, boîte 3D ou écran IPS pour voir l’estimation des pièces et l’aperçu 3D.',
    },
  },
  {
    icon: '📩',
    title: 'Condividi l’idea',
    description:
      'Salva il render o mandamelo su Instagram o email per scambiarci idee, suggerimenti tecnici o valutare una creazione da collezione.',
    titleI18n: { en: 'Share the concept', es: 'Comparte la idea', fr: 'Partagez l’idée' },
    descriptionI18n: {
      en: 'Save your render or send it via Instagram or email to swap ideas, tech tips or discuss a collector build.',
      es: 'Guarda el render o envíalo por Instagram o email para charlar entre aficionados.',
      fr: 'Enregistrez le rendu ou envoyez-le sur Instagram pour échanger entre passionnés.',
    },
  },
  {
    icon: '📦',
    title: 'Banco artigianale',
    description:
      'Ogni pezzo nasce nel tempo libero per pura passione: circa 1 settimana per i Casio e 4–5 settimane per i restauri Game Boy.',
    titleI18n: { en: 'Hobbyist workbench', es: 'Taller aficionado', fr: 'Établi passionné' },
    descriptionI18n: {
      en: 'Each piece is crafted in spare time out of passion: roughly 1 week for Casio dials and 4–5 weeks for Game Boy restorations.',
      es: 'Cada pieza nace en tiempo libre por afición: aprox. 1 semana para Casio y 4–5 semanas para Game Boy.',
      fr: 'Chaque pièce naît sur le temps libre par passion : environ 1 semaine pour Casio et 4–5 semaines pour Game Boy.',
    },
  },
]
