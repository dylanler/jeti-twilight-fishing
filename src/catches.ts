// Original pocket field-guide drawings, in a 200 by 120 view box.
const fishNames = [
  'Siakap',
  'Kerapu',
  'Udang Galah',
  'Pari',
  'Ikan Merah',
  'Sotong',
  'Tin Milo',
  'Selipar Jepun',
]
export const species = fishNames.map((name, id) => ({
  id,
  name,
  sub: [
    'Barramundi',
    'Grouper',
    'Giant freshwater prawn',
    'Stingray',
    'Red snapper',
    'Squid',
    'Vintage Milo tin',
    'Flip-flop',
  ][id],
  note: [
    'A flash of silver under the jetty. At home, someone’s already slicing ginger for siakap stim.',
    'Spotted among the old wooden piles. Pak Long swears the biggest one still lives under his boat.',
    'Those blue claws! One of these in a bowl of mee udang and the whole table goes quiet.',
    'A little kite beneath the waves. For a moment, you thought you’d hooked the seabed.',
    'Red as the last light over the strait. Mak’s fish head curry comes to mind.',
    'A little jet of ink on your slippers. At least the squid got the last word.',
    'Remember the green Milo truck after sports day? Somehow it always tasted better.',
    'Size 8, left foot. Somewhere in Sekinchan, somebody’s still hopping home.',
  ][id],
  tier: ['Common', 'Uncommon', 'Uncommon', 'Rare', 'Common', 'Common', 'Keepsake', 'Keepsake'][id],
  min: [0.65, 1.1, 0.12, 1.8, 0.57, 0.21, 0, 0][id],
  max: [5, 6.5, 0.48, 8.4, 3.5, 0.94, 0, 0][id],
  weight: [23, 15, 12, 8, 20, 16, 3, 3][id],
}))
export type RecordEntry = { count: number; best: number }
export type Logbook = Record<number, RecordEntry>
export function nextCatch(log: Logbook, period: number, power: number) {
  const chances = species.map(
    (f) => f.weight * (log[f.id] ? 1 : 2.15) * (period === 2 && f.id === 5 ? 1.35 : 1),
  )
  let r = Math.random() * chances.reduce((a, b) => a + b)
  const fish = species.find((f) => (r -= chances[f.id]) <= 0) ?? species[0]
  const kg =
    Math.round(100 * (fish.min + (fish.max - fish.min) * (0.87 * Math.random() ** 1.7 + 0.13 * power))) / 100
  const prev = log[fish.id]
  log[fish.id] = { count: (prev?.count || 0) + 1, best: Math.max(prev?.best || 0, kg) }
  return { ...fish, kg, fresh: !prev, record: prev && kg > prev.best }
}
export type Catch = ReturnType<typeof nextCatch>
export function weight(kg: number) {
  return kg < 1 ? Math.round(kg * 1000) + ' g' : kg.toFixed(2) + ' kg'
}
const ink = '#512f2d'
const path = (d: string, fill = 'none', width = 2, stroke = ink) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`
const eye = (x: number, y: number, r = 5) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#312938" stroke="#ffce79" stroke-width="2"/><circle cx="${x - 1}" cy="${y - 2}" r="${r * 0.31}" fill="white"/>`
const dots = (count: number, color: string) =>
  Array.from({ length: count }, (_, i) => {
    const angle = i * 2.399,
      r = Math.sqrt(i / count)
    return `<circle cx="${91 + 42 * r * Math.cos(angle)}" cy="${57 + 21 * r * Math.sin(angle)}" r="${(i % 3) + 1}" opacity=".7" fill="${color}"/>`
  }).join('')
function fish(id: number) {
  const red = id === 4,
    rock = id === 1
  const fin = red ? '#cf452a' : rock ? '#a46035' : '#71899b'
  const g = red ? '#e8573b' : rock ? '#a57339' : '#5b9796'
  const body = red ? '#ffa35f' : rock ? '#d0ad66' : '#a7ccbd'
  return (
    `<defs><linearGradient id="scale${id}" x2="0" y2="1"><stop stop-color="${g}"/><stop offset=".54" stop-color="${body}"/><stop offset="1" stop-color="#fff5ca"/></linearGradient></defs>` +
    path(
      rock ? 'M139 53Q193 9 182 61Q189 101 140 73Z' : 'M137 53Q148 54 180 29L170 59L182 89Q154 67 137 71Z',
      fin,
    ) +
    path('M57 36L64 14L72 25L78 10L86 23L94 12L99 25L109 18L115 27Q140 18 145 48L127 52Z', fin) +
    path('M67 77L95 103L93 80M102 84Q140 111 138 66Z', fin) +
    path(
      'M13 64Q39 33 67 31Q98 23 133 45L149 52L148 69Q139 70 127 78C96 100 46 92 24 75L13 72L25 68Z',
      `url(#scale${id})`,
      2.6,
    ) +
    (rock ? dots(41, '#723626') : path('M52 61Q89 49 144 62M68 65Q112 59 136 65', 'none', 2, '#fff1b36b')) +
    path('M50 43Q65 69 45 77M57 43Q71 60 57 71M13 64L36 68L29 63') +
    path('M67 62Q92 61 103 71Q86 86 67 62Z', fin, 1.6) +
    path(
      'M76 36l-3-11M86 33l-3-10M97 32l-1-7M105 33l3-8M151 55l17-12M151 60l17-2M151 65l16 8M77 67l17 5',
      'none',
      1.3,
      '#572f2b88',
    ) +
    eye(39, 52, 6)
  )
}
function detail(id: number) {
  switch (id) {
    case 2:
      return (
        path(
          'M52 47Q5 -8 4 64M56 46Q22 0 79 6M62 65Q16 68 13 102M63 65Q37 93 38 103',
          'none',
          2.2,
          '#bc582f',
        ) +
        path(
          'M78 56L24 42L52 56Q46 79 95 66C159 35 163 88 129 87L110 76L95 95L122 92Q179 114 173 61Q167 14 78 35Z',
          '#ef9242',
        ) +
        path(
          'M86 33Q100 44 94 67M106 29Q119 42 114 62M126 30Q141 38 137 60M151 36L153 61M171 56L156 68M170 81L153 77M149 95L143 86M75 66L64 83M86 68L79 90M102 65L94 86',
        ) +
        path(
          'M65 64L39 88L10 84L14 69L21 77L38 79L64 54M72 68L57 95L31 105L13 98L32 98L52 89L67 63',
          '#346580',
        ) +
        eye(58, 46)
      )
    case 3:
      return (
        path('M103 58Q160 75 189 105Q151 65 112 52', '#866456') +
        path('M19 49Q45 44 69 13Q95 11 123 26L134 63Q107 79 70 104Q50 97 36 72Z', '#627787', 3) +
        path('M26 52Q55 54 72 27Q110 25 123 32M40 71Q76 96 123 66', 'none', 5, '#a5bab5') +
        dots(19, '#75e6f8') +
        eye(48, 45, 4) +
        eye(46, 68, 4)
      )
    case 5:
      return (
        path('M75 39Q145 1 177 37L182 63Q172 99 121 84Z', '#c05553') +
        path(
          'M73 39Q40 50 12 17M58 65Q28 111 13 82M65 59Q23 42 11 62M61 72Q36 87 12 74M71 54Q39 16 16 40',
          'none',
          6,
          '#d87458',
        ) +
        path('M76 40Q149 15 187 52Q144 82 79 76Q56 89 44 69Q39 40 76 40Z', '#fba578') +
        path('M82 48Q129 28 165 50M81 66Q118 70 144 60', 'none', 5, '#ffe1a4') +
        path('M84 43Q73 52 82 77') +
        eye(63, 56, 9)
      )
    case 6:
      return (
        `<g transform="rotate(14 100 60)">` +
        path('M64 20Q99 8 136 20V100Q99 112 64 100Z', '#288456', 3) +
        path('M64 20Q100 12 136 20Q100 32 64 20M64 97Q109 105 136 97V102Q103 111 64 102Z', '#cda268') +
        path('M65 32Q91 46 135 28V59Q111 78 65 81Z', '#fbf4c7', 0.5) +
        path('M65 87Q82 75 98 88L114 77L136 88V95Q104 103 65 95Z', '#8b472f', 1) +
        '<text x="69" y="68" fill="#754021" font-size="25" font-weight="1000" font-style="italic" transform="rotate(-10 69 68)">MILO</text></g>'
      )
    case 7:
      return (
        `<g transform="rotate(-24 100 60)">` +
        path(
          'M55 26Q82 11 126 28Q182 37 170 73Q157 96 116 87C69 83 37 104 27 73Q21 48 55 26Z',
          '#88b3b4',
          3,
        ) +
        path(
          'M55 23Q82 11 126 25Q182 32 168 65Q148 79 118 77Q98 71 62 79Q24 90 27 61Q27 35 55 23Z',
          '#ffecc6',
        ) +
        path('M106 37Q76 9 58 50Q74 90 107 68', 'none', 14, '#342831') +
        path('M106 37Q76 9 58 50Q74 90 107 68', 'none', 10, '#315c99') +
        '</g>'
      )
    default:
      return fish(id)
  }
}
export const art = (id: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 120" role="img" aria-label="${fishNames[id]}" class="art">${detail(id)}</svg>`
