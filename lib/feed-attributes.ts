// Titres, matières et couleurs envoyés à Google Shopping, déduits du nom et de la description.
// Google classe les fiches d'après le titre : « Boucles d'Oreilles Mira » seul ne ressort sur aucune recherche.
// Les noms affichés sur la boutique ne changent pas.

const TYPE_BY_COLLECTION: Record<string, string> = {
  colliers: 'Collier',
  bracelets: 'Bracelet',
  bagues: 'Bague',
  'boucles-doreilles': "Boucles d'oreilles",
}
const TYPE_WORDS = /collier|sautoir|pendentif|cha[iî]ne|bracelet|jonc|bague|boucles|cr[ée]oles|necklace|ring/i

// Pierres citées sans ambiguïté dans les textes ; « turquoise » et « perle » demandent un contexte précis
const STONES: [RegExp, string][] = [
  [/perles? d'eau douce/, "perles d'eau douce"],
  [/quartz rose/, 'quartz rose'],
  [/lapis/, 'lapis-lazuli'],
  [/améthyste/, 'améthyste'],
  [/tourmaline/, 'tourmaline'],
  [/malachite/, 'malachite'],
  [/aigue-marine/, 'aigue-marine'],
  [/pierres? turquoises?|en turquoise|pendentif turquoise/, 'turquoise'],
  [/\bjade\b/, 'jade'],
  [/\bnacre/, 'nacre'],
  [/perles? (?:de |en |blanche|naturelle|baroque|fine)/, 'perles'],
]

const COLORS: [RegExp, string][] = [
  [/\bdorée?s?\b|plaqué or/, 'Doré'],
  [/\bargentée?s?\b|argent (?:sterling )?925|s925/, 'Argenté'],
  [/\bbleue?s?\b|lapis|aigue-marine/, 'Bleu'],
  [/\bverte?s?\b|malachite|\bjade\b/, 'Vert'],
  [/\broses?\b/, 'Rose'],
  [/\bviolet|améthyste/, 'Violet'],
  [/\bnoire?s?\b/, 'Noir'],
  [/\bblanche?s?\b|\bnacre/, 'Blanc'],
  [/multicolore/, 'Multicolore'],
]

export function feedAttributes(name: string, description: string, collectionSlug?: string) {
  const nameText = name.toLowerCase().replace(/’/g, "'")
  const text = `${name} ${description}`.toLowerCase().replace(/’/g, "'")

  // Métal : annoncé seulement si le nom et la description ne se contredisent pas
  const silver = /argent (?:sterling )?925|s925/.test(text)
  const steel = /acier inoxydable/.test(text)
  const golden = /\bdorée?s?\b/.test(text)
  let metal = ''
  if (silver && !steel) metal = 'argent 925'
  else if (steel && !silver) metal = golden ? 'acier inoxydable doré' : 'acier inoxydable'

  const stones = STONES.filter(([pattern]) => pattern.test(text)).map(([, label]) => label)
  // « perles » est redondant dès que les perles d'eau douce sont citées
  const uniqueStones = stones.includes("perles d'eau douce") ? stones.filter((s) => s !== 'perles') : stones

  const materials = [metal, ...uniqueStones].filter(Boolean)
  const colors = COLORS.filter(([pattern]) => pattern.test(text)).map(([, label]) => label)

  // Nom sans le slogan (« … - Élégance et Simplicité ») ; une variante courte (« - Citrine ») est gardée
  const [first, ...rest] = name.replace(/[;,.\s]+$/, '').split(' - ')
  const tagline = rest.join(' - ')
  let head = tagline && tagline.trim().split(/\s+/).length <= 2 ? `${first.trim()} – ${tagline.trim()}` : first.trim()
  if (!TYPE_WORDS.test(head)) {
    const type = TYPE_BY_COLLECTION[collectionSlug ?? '']
    if (type) head = `${type} ${head}`
  }

  // Matières absentes du nom, ajoutées à la suite (3 au plus) ; un bijou doré sans métal connu est dit « doré »
  const headText = head.toLowerCase().replace(/’/g, "'")
  const extras = (materials.length > 0 ? materials : golden ? ['doré'] : [])
    .filter((m) => !headText.includes(m.split(' ')[0]) && !(m === 'argent 925' && /s925/.test(headText)))
    .filter((m) => !(m === 'perles' && /nacre|perl/.test(headText + uniqueStones.join(' ').replace('perles', ''))))
    .slice(0, 3)
  const detail = extras.length > 1 ? `${extras.slice(0, -1).join(', ')} et ${extras[extras.length - 1]}` : extras[0]
  const title = [head, detail, 'bijou fait main'].filter(Boolean).join(' – ')

  return {
    title: title.slice(0, 150),
    material: materials.slice(0, 3).join('/'),
    color: colors.slice(0, 3).join('/'),
  }
}
