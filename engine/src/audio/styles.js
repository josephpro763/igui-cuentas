// Estilos musicales de Igui: armonía, ritmo y orquestación de cada uno, como datos.
//
// Capas: { id, voice, lo, min (energía mínima 1-4), gain, pan, rev, echo, ... } y una forma de tocar:
//   pad: acordes largos · comp: [[pulso, duración], …] · arp: { rate, order, oct, gate } · bass: patrón
//   counter: segunda melodía · ost: ostinato por grados · drone: nota pedal
// Los compases van separados por espacios y «a-b» reparte dos acordes en un compás.

const POP = { mayor: ['I V vi IV', 'I vi IV V', 'vi IV I V', 'I iii IV V', 'IV I V vi'], menor: ['i VI III VII', 'i VII VI VII', 'i iv VI V', 'i III VII VI', 'VI VII i i'] };
const POP_B = { mayor: ['IV V iii vi IV V I I', 'vi V IV V', 'ii IV I V', 'IV V vi iii IV I IV V'], menor: ['iv VII III VI iv i V V', 'VI VII i III', 'iv VI i V', 'III VII iv VI'] };
const QUEST = { mayor: ['I bVII IV I', 'I IV bVII I', 'I V/3 vi IV', 'I IV I V'], lidio: ['I II I II', 'I II vii I'], mixolidio: ['I bVII IV I', 'I v IV I'], menor: ['i VII VI VII', 'i VI VII i', 'i III VII i'], dorico: ['i IV i VII', 'i III IV i', 'i VII IV i'] };
const JAZZ = { mayor: ['ii7 V13 Imaj9 VI7b9', 'Imaj7 vi7 ii9 V13', 'iii7 VI7b9 ii7 V7', 'Imaj9 IVmaj7 iii7-VI7b9 ii7-V7'], menor: ['iim7b5 V7b9 i7 i6', 'i7 iv7 VII9 IIImaj7'] };
const LOFI = { mayor: ['IVmaj7 iii7 vi9 vi9', 'ii9 V13 Imaj9 vi7', 'Imaj9 vi9 IVmaj9 V9sus', 'IVmaj9 V9 iii7 vi9'], menor: ['i9 VImaj7 IIImaj7 VII9', 'i9 iv9 VImaj7 v7', 'VImaj7 v7 i9 i9'] };
const DARK = { menor: ['i VI iv V', 'i bII i VII', 'i VI bII V'], armonica: ['i iv V i', 'i VI iv V', 'i bII V i'], frigio: ['i bII i bII', 'i bII VII i', 'i VII bII i'] };

const TAIKO = { 2: { timbalgrave: 'x.......x.......' }, 3: { timbalgrave: 'x..x..x.x..x..xo', timbal: '....o.......o.o.' }, 4: { timbalgrave: 'x..xx.x.x..xx.xx', timbal: 'o.o.o.oo.oo.o.oo', crash: 'x...............' } };
const ROCK = { 2: { bombo: 'x.......x.o.....', caja: '....x.......x...', platillo: 'x.o.x.o.x.o.x.o.' }, 3: { bombo: 'x..x..x.x..x....', caja: '....x.......x...', platillo: 'x.o.x.o.x.o.x.o.' }, 4: { bombo: 'x..x..xxx..x..x.', caja: '....x..-.-..x..-', abierto: 'x...x...x...x...', platillo: 'xooox.ooxooox.oo' } };
const HOUSE = { 2: { bombo: 'x...x...x...x...', platillo: '..x...x...x...x.' }, 3: { bombo: 'x...x...x...x...', abierto: '..x...x...x...x.', palmas: '....x.......x...', platillo: 'o-.oo-.oo-.oo-.o' }, 4: { bombo: 'x...x...x...x...', abierto: '..x...x...x...x.', palmas: '....x.......x..o', platillo: 'xooxxooxxooxxoox', aro: '...o..o....o..o.' } };
const DUSTY = { 2: { bombo: 'x.......x.......', cajasuave: '....x.......x...', platillo: 'o...o...o...o...' }, 3: { bombo: 'x......xx.o.....', cajasuave: '....x..-....x..-', platillo: 'x.o-x.o.x.o-x.oo' }, 4: { bombo: 'x..o...xx.o...o.', cajasuave: '....x..-.-..x..-', platillo: 'x.ooxoo.x.ooxooo', abierto: '..............o.' } };
const CHIP = { 2: { bombo8: 'x.......x.......', platillo8: 'x.x.x.x.x.x.x.x.' }, 3: { bombo8: 'x...o...x..x....', caja8: '....x.......x...', platillo8: 'x.xox.xox.xox.xo' }, 4: { bombo8: 'x..x..x.x..x..x.', caja8: '....x..-....x.oo', platillo8: 'xoxoxoxoxoxoxoxo' } };
const BOSSA = { 1: { maraca: 'o.o.o.o.o.o.o.o.' }, 2: { bombo: 'x..ox..ox..ox..o', aro: 'x..x..x...x..x..', maraca: 'xoxoxoxoxoxoxoxo' }, 4: { bombo: 'x..ox..ox..ox..o', aro: 'x..x..x...x..x..', maraca: 'xoxoxoxoxoxoxoxo', triangulito: '....o.......o...' } };

export const STYLES = {
  chiptune: {
    name: 'chiptune', bpm: [136, 160], modes: { mayor: 3, menor: 2 }, a: POP, b: POP_B, human: 0, wet: 0.35,
    mel: { voice: 'pulso25', lo: 67, hi: 86, r: 'viva', rb: 'rapida', echo: 0.22, rev: 0.05, gain: 0.72 },
    layers: [
      { id: 'arpegio', voice: 'pulso12', lo: 60, min: 1, arp: { rate: 0.25, order: 'sube', oct: 2, gate: 0.85 }, gain: 0.34, pan: 0.4 },
      { id: 'segunda', voice: 'pulso', lo: 60, hi: 76, min: 4, counter: 'tercera', gain: 0.3, pan: -0.4 },
      { id: 'bajo', voice: 'triangulo', lo: 33, min: 1, bass: 'octavas', gain: 0.85 },
    ], drums: CHIP, dg: 0.75,
  },
  aventura: {
    name: 'aventura', bpm: [104, 124], modes: { mayor: 3, mixolidio: 2, lidio: 1 }, a: QUEST, b: POP_B, human: 1, wet: 0.9,
    mel: { voice: 'metales', lo: 60, hi: 79, r: 'media', rb: 'viva', rev: 0.35, gain: 0.8, alt: 'flauta' },
    layers: [
      { id: 'cuerdas', voice: 'cuerdas', lo: 55, min: 1, pad: true, gain: 0.55, rev: 0.4, pan: -0.25 },
      { id: 'arpa', voice: 'arpa', lo: 60, min: 1, arp: { rate: 0.5, order: 'subebaja', oct: 2, gate: 2 }, gain: 0.5, rev: 0.4, pan: 0.45 },
      { id: 'pizzicato', voice: 'pizzicato', lo: 55, min: 3, comp: [[0, 0.4], [1.5, 0.4], [2, 0.4], [3, 0.4], [3.5, 0.4]], gain: 0.4, rev: 0.25, pan: -0.45 },
      { id: 'flauta', voice: 'flauta', lo: 72, hi: 90, min: 4, counter: 'eco', gain: 0.35, rev: 0.4, pan: 0.3 },
      { id: 'chelos', voice: 'chelo', lo: 36, min: 2, bass: 'marcha', gain: 0.7, rev: 0.2 },
    ], drums: { 3: { timbalgrave: 'x.....x.x.......', caja: '..o-..o-..o-x.o-' }, 4: { timbalgrave: 'x..x..x.x..x..x.', caja: 'x.o-x.o-x.o-x.oo', crash: 'x...............' } }, dg: 0.55,
  },
  jefe: {
    name: 'batalla final', bpm: [150, 172], modes: { armonica: 3, frigio: 2 }, a: DARK, b: { armonica: ['VI VII i V', 'iv i bII V'], frigio: ['i bII III bII', 'VI VII i bII'] }, human: 0.3, wet: 0.6,
    mel: { voice: 'metales', lo: 57, hi: 77, r: 'media', rb: 'viva', rev: 0.3, gain: 0.8, alt: 'solista' },
    layers: [
      { id: 'ostinato', voice: 'chelo', lo: 48, min: 1, ost: { rate: 0.25, steps: [0, 0, 2, 0, 0, 1, 0, 2] }, gain: 0.5, rev: 0.2, pan: -0.3 },
      { id: 'guitarra', voice: 'distorsion', lo: 40, min: 3, power: [[0, 0.9], [1, 0.4], [1.5, 0.4], [2, 0.9], [3, 0.4], [3.5, 0.4]], gain: 0.55, pan: 0.35, rev: 0.08 },
      { id: 'coro', voice: 'coro', lo: 58, min: 3, pad: true, gain: 0.5, rev: 0.5 },
      { id: 'cuerdas', voice: 'cuerdas', lo: 60, min: 4, counter: 'larga', hi: 84, gain: 0.45, rev: 0.35, pan: 0.3 },
      { id: 'bajo', voice: 'bajo', lo: 28, min: 1, bass: 'galope', gain: 0.8 },
    ], drums: { 2: { timbalgrave: 'x..x..x.x..x..x.' }, 3: { bombo: 'x.xxx.x.x.xxx.x.', caja: '....x.......x...', platillo: 'x.x.x.x.x.x.x.x.' }, 4: { bombo: 'xxxxx.x.xxxxx.xx', caja: '....x.......x.oo', abierto: 'x...x...x...x...', timbalgrave: 'x.......x.......' } }, dg: 0.85,
  },
  epica: {
    name: 'épica', bpm: [82, 104], modes: { menor: 4, dorico: 1 }, a: { menor: ['i VI III VII', 'i VII VI VII', 'i VI iv V'], dorico: ['i VII IV i', 'i IV VII i'] }, b: { menor: ['VI VII i i', 'iv VI VII i', 'VI III VII i'], dorico: ['III IV i i', 'VII IV i i'] }, human: 0.6, wet: 1.1,
    mel: { voice: 'metales', lo: 55, hi: 75, r: 'lenta', rb: 'media', rev: 0.45, gain: 0.9 },
    layers: [
      { id: 'ostinato', voice: 'pizzicato', lo: 50, min: 1, ost: { rate: 0.5, steps: [0, 1, 2, 1, 0, 1, 2, 1] }, gain: 0.5, rev: 0.3, pan: -0.35 },
      { id: 'violines', voice: 'chelo', lo: 55, min: 2, ost: { rate: 0.25, steps: [0, 0, 1, 0, 2, 0, 1, 0] }, gain: 0.34, rev: 0.3, pan: 0.35 },
      { id: 'coro', voice: 'coro', lo: 57, min: 3, pad: true, gain: 0.62, rev: 0.6 },
      { id: 'cuerdas', voice: 'cuerdas', lo: 52, min: 1, pad: true, gain: 0.6, rev: 0.45 },
      { id: 'agudos', voice: 'cuerdas', lo: 72, hi: 91, min: 4, counter: 'larga', gain: 0.4, rev: 0.5, pan: 0.25 },
      { id: 'grave', voice: 'chelo', lo: 31, min: 1, bass: 'larga', gain: 0.8, rev: 0.2 },
    ], drums: TAIKO, dg: 0.85,
  },
  lofi: {
    name: 'lofi', bpm: [72, 86], modes: { mayor: 3, menor: 2 }, a: LOFI, b: LOFI, swing16: 0.09, human: 1.4, wet: 0.5, vinyl: 0.35, warm: 7200,
    mel: { voice: 'vibrafono', lo: 67, hi: 84, r: 'media', rb: 'media', rest: 0.32, rev: 0.3, echo: 0.2, gain: 0.55, alt: 'cajita' },
    layers: [
      { id: 'rhodes', voice: 'rhodes', lo: 52, min: 1, comp: [[0, 1.4], [1.75, 0.7], [2.5, 1.4]], size: 4, gain: 0.72, rev: 0.22, chorus: true, pan: -0.12 },
      { id: 'guitarra', voice: 'nylon', lo: 60, min: 3, arp: { rate: 0.5, order: 'azar', oct: 1, gate: 1.4, skip: 0.45 }, gain: 0.42, rev: 0.3, pan: 0.4 },
      { id: 'bajo', voice: 'bajosub', lo: 31, min: 1, bass: 'perezoso', gain: 0.85 },
    ], drums: DUSTY, dg: 0.7,
  },
  ambiental: {
    name: 'ambiental', bpm: [58, 70], modes: { lidio: 2, mayor: 2, dorico: 1 }, a: { lidio: ['Imaj7 II Imaj7 vii', 'Imaj9 II vi7 II'], mayor: ['Imaj9 IVmaj9 vi9 IVmaj9', 'I IVmaj7 I vsus4'], dorico: ['i9 IV i9 VII'] }, b: { lidio: ['vi7 II Imaj7 Imaj7'], mayor: ['vi9 iii7 IVmaj9 Imaj9'], dorico: ['VII IV i9 i9'] }, human: 1, wet: 1.6, room: 1.1,
    mel: { voice: 'campana', lo: 72, hi: 91, r: 'lenta', rb: 'lenta', rest: 0.4, rev: 0.7, echo: 0.35, gain: 0.34 },
    layers: [
      { id: 'nube', voice: 'almohadilla', lo: 50, min: 1, pad: true, size: 4, gain: 0.8, rev: 0.5 },
      { id: 'brillo', voice: 'almohadilla2', lo: 67, min: 2, pad: true, size: 3, gain: 0.4, rev: 0.6, pan: 0.3 },
      { id: 'gotas', voice: 'arpa', lo: 67, min: 2, arp: { rate: 1, order: 'azar', oct: 2, gate: 3, skip: 0.4 }, gain: 0.34, rev: 0.6, echo: 0.3, pan: -0.4 },
      { id: 'fondo', voice: 'bajosub', lo: 33, min: 1, bass: 'larga', gain: 0.6 },
    ],
  },
  synthwave: {
    name: 'synthwave', bpm: [96, 112], modes: { menor: 4, dorico: 1 }, a: { menor: ['i VI III VII', 'VI VII i i', 'i VII VI VI', 'i III VI VII'], dorico: ['i VII IV i', 'i IV VI VII'] }, b: { menor: ['iv VI VII i', 'VI VII v i', 'iv i VI VII'], dorico: ['III VII IV i'] }, human: 0, wet: 0.8, pump: 0.45,
    mel: { voice: 'solista', lo: 62, hi: 81, r: 'media', rb: 'viva', rev: 0.35, echo: 0.3, gain: 0.72 },
    layers: [
      { id: 'colchon', voice: 'almohadilla', lo: 53, min: 1, pad: true, gain: 0.72, rev: 0.4, duck: 1 },
      { id: 'arpegio', voice: 'arpegio', lo: 57, min: 2, arp: { rate: 0.25, order: 'subebaja', oct: 2, gate: 0.8 }, gain: 0.4, rev: 0.2, echo: 0.25, pan: 0.35, duck: 0.6 },
      { id: 'sierra', voice: 'supersierra', lo: 60, min: 4, comp: [[0, 1.4], [1.5, 1.4], [3, 0.9]], size: 3, gain: 0.45, rev: 0.3, duck: 1, pan: -0.2 },
      { id: 'bajo', voice: 'bajosintetico', lo: 33, min: 1, bass: 'corcheas', gain: 0.85, duck: 0.7 },
    ], drums: { 2: { bombo: 'x.......x.......', platillo: 'x.x.x.x.x.x.x.x.' }, 3: { bombo: 'x...x...x...x...', caja: '....x.......x...', platillo: 'x.o.x.o.x.o.x.o.' }, 4: { bombo: 'x...x...x...x..o', caja: '....x.......x...', palmas: '....x.......x...', platillo: 'xoo-xoo-xoo-xoo-', timbal: '..............oo' } }, dg: 0.85, gated: true,
  },
  piano: {
    name: 'piano', bpm: [66, 88], modes: { mayor: 2, menor: 3 }, a: { mayor: ['I V/3 vi IV', 'I iii IV V', 'IV I/3 ii V'], menor: ['i VI III VII', 'i v/3 VI iv', 'VI VII i i'] }, b: POP_B, human: 1.5, wet: 0.9,
    mel: { voice: 'piano', lo: 65, hi: 86, r: 'lenta', rb: 'media', rev: 0.3, gain: 0.95, lines: 1 },
    layers: [
      { id: 'mano izquierda', voice: 'piano', lo: 46, min: 1, arp: { rate: 0.5, order: [0, 2, 3, 4, 3, 2, 4, 2], oct: 2, gate: 1.9, fromBass: true }, gain: 0.6, rev: 0.3, pan: -0.15 },
      { id: 'armonía', voice: 'piano', lo: 58, min: 3, comp: [[0, 3.8]], size: 3, gain: 0.36, rev: 0.35, pan: 0.1 },
      { id: 'graves', voice: 'piano', lo: 31, min: 2, bass: 'larga', gain: 0.55, rev: 0.25, pan: -0.2 },
    ],
  },
  fantasia: {
    name: 'fantasía', bpm: [84, 104], modes: { lidio: 2, dorico: 2, mayor: 1 }, a: { lidio: ['I II I vii', 'I II vi II'], dorico: ['i IV i VII', 'i III IV i'], mayor: ['I iii IV iv', 'I bVI IV I'] }, b: { lidio: ['vi II I I', 'iii II I II'], dorico: ['VII IV i i', 'III VII i IV'], mayor: ['vi iii IV I', 'bVI bVII I I'] }, human: 1, wet: 1.2,
    mel: { voice: 'ocarina', lo: 67, hi: 86, r: 'media', rb: 'viva', rev: 0.45, echo: 0.15, gain: 0.72, alt: 'flauta' },
    layers: [
      { id: 'arpa', voice: 'arpa', lo: 53, min: 1, arp: { rate: 0.5, order: 'subebaja', oct: 2, gate: 2.4 }, gain: 0.6, rev: 0.4, pan: 0.3 },
      { id: 'coro', voice: 'coro', lo: 57, min: 2, pad: true, gain: 0.45, rev: 0.6 },
      { id: 'celesta', voice: 'cajita', lo: 79, hi: 96, min: 3, counter: 'eco', gain: 0.32, rev: 0.5, pan: -0.4 },
      { id: 'cuerdas', voice: 'cuerdas', lo: 55, min: 3, pad: true, gain: 0.42, rev: 0.45, pan: -0.2 },
      { id: 'chelo', voice: 'chelo', lo: 36, min: 1, bass: 'larga', gain: 0.55, rev: 0.3 },
    ], drums: { 3: { timbalgrave: 'x.......o.......', triangulito: '....x.......x...' }, 4: { timbalgrave: 'x.....o.x.......', triangulito: '....x.......x...', maraca: 'x.o.x.o.x.o.x.o.' } }, dg: 0.45,
  },
  terror: {
    name: 'terror', bpm: [54, 68], modes: { frigio: 2, locrio: 1, armonica: 2 }, a: { frigio: ['i bII i bII', 'i i bII i'], locrio: ['i bII i VI', 'i i bV i'], armonica: ['i bII viidim7 i', 'i VI bII V'] }, b: { frigio: ['i bV bII i'], locrio: ['i bV i bII'], armonica: ['iv bII V V'] }, human: 1.5, wet: 1.6, room: 1.2,
    mel: { voice: 'cajita', lo: 69, hi: 88, r: 'media', rb: 'lenta', rest: 0.25, rev: 0.6, echo: 0.2, gain: 0.42 },
    layers: [
      { id: 'zumbido', voice: 'almohadilla', lo: 36, min: 1, drone: [0, 7], gain: 0.8, rev: 0.4 },
      { id: 'cuerdas', voice: 'cuerdas', lo: 62, min: 2, cluster: true, gain: 0.32, rev: 0.6, pan: 0.35 },
      { id: 'coro', voice: 'coro', lo: 55, min: 3, pad: true, size: 3, gain: 0.45, rev: 0.7, pan: -0.25 },
      { id: 'fondo', voice: 'bajosub', lo: 28, min: 1, bass: 'larga', gain: 0.75 },
    ], drums: { 2: { bombo808: 'x..o............' }, 3: { bombo808: 'x..o....x..o....', aro: '......-.......-.' }, 4: { timbalgrave: 'x..o....x..o..x.', aro: '..-...-...-...-.' } }, dg: 0.6, scrape: 0.5,
  },
  jazz: {
    name: 'jazz', bpm: [112, 144], modes: { mayor: 3, menor: 1 }, a: JAZZ, b: { mayor: ['IVmaj7 #ivdim7 iii7 VI7b9', 'iii7 VI7b9 ii7 V13', 'IVmaj7 iv7 Imaj7 VI7b9'], menor: ['iv7 VII9 IIImaj7 VImaj7', 'VImaj7 iim7b5 V7b9 i6'] }, swing: 0.155, human: 1, wet: 0.55,
    mel: { voice: 'clarinete', lo: 62, hi: 82, r: 'viva', rb: 'viva', rest: 0.2, rev: 0.25, gain: 0.85, alt: 'vibrafono', chroma: 0.18 },
    layers: [
      { id: 'piano', voice: 'piano', lo: 53, min: 1, comp: [[0, 0.5], [1.5, 0.4], [3.5, 0.4]], comp2: [[0.5, 0.4], [2, 0.9]], size: 4, gain: 0.52, rev: 0.2, pan: -0.3 },
      { id: 'contrabajo', voice: 'contrabajo', lo: 33, min: 1, bass: 'caminante', gain: 0.95 },
    ], drums: { 1: { ride: 'x...x.o.x...x.o.' }, 2: { ride: 'x...x.o.x...x.o.', platillo: '....x.......x...', cajasuave: '..........-.....' }, 4: { ride: 'x...x.o.x...x.o.', platillo: '....x.......x...', cajasuave: '..-...o.....-.o.', bombo: 'o.......-.....o.' } }, dg: 0.55,
  },
  techno: {
    name: 'techno', bpm: [126, 134], modes: { menor: 3, frigio: 2 }, a: { menor: ['i i VI VII', 'i i i VII', 'i i iv i'], frigio: ['i i bII i', 'i bII i i'] }, b: { menor: ['VI VI VII i', 'iv iv i i'], frigio: ['bII bII i i'] }, human: 0, wet: 0.6, pump: 0.55,
    mel: { voice: 'arpegio', lo: 60, hi: 79, r: 'rapida', rb: 'rapida', rest: 0.25, rev: 0.25, echo: 0.35, gain: 0.5 },
    layers: [
      { id: 'acido', voice: 'acido', lo: 36, min: 2, ost: { rate: 0.25, steps: [0, 0, 3, 0, 1, 0, 0, 3, 0, 2, 0, 0, 3, 1, 0, 2] }, gain: 0.6, echo: 0.12, duck: 0.5, pan: 0.1 },
      { id: 'golpes', voice: 'supersierra', lo: 57, min: 3, comp: [[0.75, 0.3], [2.25, 0.3], [3.5, 0.25]], size: 3, gain: 0.42, rev: 0.35, duck: 0.6 },
      { id: 'colchon', voice: 'almohadilla', lo: 52, min: 1, pad: true, gain: 0.5, rev: 0.4, duck: 1 },
      { id: 'bajo', voice: 'bajosub', lo: 31, min: 1, bass: 'contratiempo', gain: 0.95, duck: 0.8 },
    ], drums: HOUSE, dg: 0.95,
  },
  house: {
    name: 'house', bpm: [120, 126], modes: { menor: 3, mayor: 2 }, a: { menor: ['i7 VImaj7 IIImaj7 VII', 'i9 iv9 VImaj7 v7'], mayor: ['IVmaj7 V vi7 iii7', 'ii7 IVmaj7 vi7 V'] }, b: { menor: ['iv7 v7 i7 i7', 'VImaj7 VII i7 III'], mayor: ['IVmaj7 iii7 ii7 V'] }, human: 0.3, wet: 0.7, pump: 0.5,
    mel: { voice: 'solista', lo: 62, hi: 81, r: 'viva', rb: 'viva', rest: 0.2, rev: 0.3, echo: 0.28, gain: 0.55 },
    layers: [
      { id: 'piano', voice: 'piano', lo: 57, min: 2, comp: [[0, 0.4], [0.75, 0.4], [1.5, 0.4], [2.25, 0.4], [3, 0.4], [3.5, 0.3]], size: 4, gain: 0.62, rev: 0.2 },
      { id: 'cuerdas', voice: 'almohadilla', lo: 55, min: 1, pad: true, gain: 0.5, rev: 0.4, duck: 1 },
      { id: 'bajo', voice: 'bajosintetico', lo: 31, min: 1, bass: 'contratiempo', gain: 0.85, duck: 0.6 },
    ], drums: HOUSE, dg: 0.9,
  },
  latina: {
    name: 'latina', bpm: [90, 100], modes: { menor: 4, armonica: 1 }, a: { menor: ['i VI III VII', 'VI VII i i', 'i iv VII III'], armonica: ['i iv V i', 'i VI V V'] }, b: { menor: ['iv VII III VI', 'VI v i i'], armonica: ['iv i V i'] }, human: 0.5, wet: 0.45,
    mel: { voice: 'marimba', lo: 64, hi: 83, r: 'viva', rb: 'viva', rest: 0.12, rev: 0.2, echo: 0.18, gain: 0.85, alt: 'silbido' },
    layers: [
      { id: 'guitarra', voice: 'nylon', lo: 55, min: 1, comp: [[0, 0.7], [0.75, 0.7], [1.5, 0.45], [2, 0.7], [2.75, 0.7], [3.5, 0.45]], strum: 0.012, size: 4, gain: 0.5, rev: 0.18, pan: -0.35 },
      { id: 'colchon', voice: 'almohadilla2', lo: 57, min: 3, pad: true, gain: 0.4, rev: 0.35, pan: 0.25 },
      { id: 'bajo', voice: 'bajosub', lo: 31, min: 1, bass: 'dembow', gain: 0.95 },
    ], drums: { 2: { bombo: 'x...x...x...x...', aro: '...x..x....x..x.' }, 3: { bombo: 'x...x...x...x...', caja: '...x..x....x..x.', platillo: 'x.o.x.o.x.o.x.o.' }, 4: { bombo: 'x...x...x...x...', caja: '...x..x....x..x.', maraca: 'xoxoxoxoxoxoxoxo', conga: 'o.....o.o..o....', congaaguda: '..o.....  o...o.' } }, dg: 0.85,
  },
  salsa: {
    name: 'salsa', bpm: [90, 104], modes: { armonica: 2, dorico: 1, mayor: 1 }, a: { armonica: ['i iv V i', 'i iv V V'], dorico: ['i7 IV7 i7 IV7'], mayor: ['I IV V IV', 'I vi ii V'] }, b: { armonica: ['iv i V i', 'VI V i i'], dorico: ['VII IV7 i7 i7'], mayor: ['ii V I I'] }, human: 0.6, wet: 0.5,
    mel: { voice: 'metales', lo: 60, hi: 79, r: 'viva', rb: 'rapida', rest: 0.2, rev: 0.22, gain: 0.8, alt: 'flauta' },
    layers: [
      { id: 'montuno', voice: 'piano', lo: 60, min: 1, arp: { rate: 0.5, order: [0, 2, 1, 2, 3, 1, 2, 1], oct: 1, gate: 0.8 }, gain: 0.6, rev: 0.15, pan: -0.25 },
      { id: 'metales', voice: 'metales', lo: 60, min: 4, comp: [[1.5, 0.3], [2, 0.3], [3.5, 0.45]], size: 3, gain: 0.4, rev: 0.25, pan: 0.3 },
      { id: 'bajo', voice: 'contrabajo', lo: 33, min: 1, bass: 'tumbao', gain: 1 },
    ], drums: { 1: { claves: 'x..x..x...x.x...' }, 2: { claves: 'x..x..x...x.x...', conga: '....x.......x.x.', maraca: 'x.oox.oox.oox.oo' }, 3: { claves: 'x..x..x...x.x...', conga: 'o...x.o.o...x.xx', congaaguda: '..o.......o.....', maraca: 'xoooxoooxoooxooo', cencerro: 'x...x...x...x...' } }, dg: 0.7,
  },
  infantil: {
    name: 'infantil', bpm: [108, 126], modes: { mayor: 1 }, a: { mayor: ['I IV V I', 'I vi IV V', 'I V I V', 'I IV I V'] }, b: { mayor: ['IV I V I', 'vi iii IV V', 'IV IV I V'] }, human: 0.5, wet: 0.45,
    mel: { voice: 'silbido', lo: 72, hi: 88, r: 'media', rb: 'viva', rev: 0.2, gain: 0.7, alt: 'cajita' },
    layers: [
      { id: 'ukelele', voice: 'nylon', lo: 62, min: 1, comp: [[0, 0.5], [1, 0.4], [1.5, 0.4], [2.5, 0.4], [3, 0.5]], strum: 0.014, size: 4, gain: 0.55, rev: 0.12, pan: -0.3 },
      { id: 'marimba', voice: 'marimba', lo: 60, min: 2, arp: { rate: 0.5, order: 'subebaja', oct: 1, gate: 0.8 }, gain: 0.48, rev: 0.15, pan: 0.35 },
      { id: 'campanitas', voice: 'cajita', lo: 84, hi: 98, min: 4, counter: 'eco', gain: 0.3, rev: 0.3, pan: 0.2 },
      { id: 'bajo', voice: 'contrabajo', lo: 36, min: 1, bass: 'alterno', gain: 0.85 },
    ], drums: { 2: { bombo: 'x.......x.......', palmas: '....o.......o...' }, 3: { bombo: 'x.......x.......', palmas: '....x.......x...', maraca: 'x.o.x.o.x.o.x.o.' }, 4: { bombo: 'x.....x.x.......', palmas: '....x.......x.o.', maraca: 'xoxoxoxoxoxoxoxo', triangulito: 'x.......x.......' } }, dg: 0.55,
  },
  navidad: {
    name: 'navideña', bpm: [112, 132], modes: { mayor: 1 }, a: { mayor: ['I vi IV V', 'I IV I V', 'I V/3 vi IV'] }, b: { mayor: ['IV iv I VI7 ii V I V', 'vi iii IV V', 'IV V iii vi ii V I I'] }, human: 0.5, wet: 0.9,
    mel: { voice: 'campana', lo: 72, hi: 88, r: 'media', rb: 'viva', rev: 0.4, gain: 0.52, alt: 'cajita' },
    layers: [
      { id: 'cuerdas', voice: 'cuerdas', lo: 55, min: 1, pad: true, gain: 0.45, rev: 0.4, pan: -0.2 },
      { id: 'coro', voice: 'coro', lo: 60, min: 3, pad: true, gain: 0.45, rev: 0.5, pan: 0.2 },
      { id: 'pizzicato', voice: 'pizzicato', lo: 57, min: 2, comp: [[1, 0.4], [3, 0.4]], gain: 0.45, rev: 0.25, pan: 0.35 },
      { id: 'bajo', voice: 'contrabajo', lo: 36, min: 1, bass: 'alterno', gain: 0.8 },
    ], drums: { 1: { maraca: 'x.o.x.o.x.o.x.o.' }, 2: { maraca: 'xoxoxoxoxoxoxoxo', triangulito: 'x.......x.......' }, 4: { maraca: 'xoxoxoxoxoxoxoxo', triangulito: 'x...x...x...x...', bombo: 'x.......x.......', cajasuave: '....x.......x...' } }, dg: 0.6,
  },
  medieval: {
    name: 'medieval', bpm: [98, 118], modes: { dorico: 3, mixolidio: 1 }, beats: 3, a: { dorico: ['i VII i VII', 'i III VII i', 'i IV VII i'], mixolidio: ['I bVII I bVII', 'I IV bVII I'] }, b: { dorico: ['III VII i i', 'VII IV i i'], mixolidio: ['IV bVII I I'] }, human: 1, wet: 0.6,
    mel: { voice: 'flauta', lo: 67, hi: 86, r: 'vals', rb: 'valsviva', rev: 0.3, gain: 0.8 },
    layers: [
      { id: 'laud', voice: 'nylon', lo: 52, min: 1, arp: { rate: 0.5, order: [0, 2, 3, 2, 3, 1], oct: 2, gate: 1.4 }, gain: 0.62, rev: 0.2, pan: -0.3 },
      { id: 'zanfona', voice: 'acordeon', lo: 48, min: 2, drone: [0, 7, 12], gain: 0.26, rev: 0.25, pan: 0.25 },
      { id: 'viola', voice: 'chelo', lo: 55, hi: 74, min: 4, counter: 'tercera', gain: 0.4, rev: 0.3, pan: 0.3 },
      { id: 'bajo', voice: 'contrabajo', lo: 36, min: 2, bass: 'vals', gain: 0.7 },
    ], drums: { 2: { timbal: 'x.....o...o.' }, 3: { timbal: 'x...o.x.o.o.', maraca: 'x.o.x.o.x.o.' }, 4: { timbal: 'x..oo.x.o.oo', maraca: 'xoxoxoxoxoxo', palmas: '....x...x...' } }, dg: 0.6,
  },
  japonesa: {
    name: 'japonesa', bpm: [76, 98], modes: { hirajoshi: 3, miyako: 1 }, chords: 'menor', a: { menor: ['i VI i VI', 'i VI iv i', 'i v VI i'] }, b: { menor: ['VI v i i', 'iv VI i i'] }, human: 1.2, wet: 1,
    mel: { voice: 'koto', lo: 62, hi: 84, r: 'media', rb: 'viva', rest: 0.15, rev: 0.35, gain: 0.85, alt: 'flauta' },
    layers: [
      { id: 'niebla', voice: 'almohadilla2', lo: 57, min: 1, pad: true, open: true, gain: 0.42, rev: 0.5 },
      { id: 'arpa', voice: 'koto', lo: 50, min: 2, arp: { rate: 0.5, order: [0, 1, 2, 3, 2, 1], oct: 2, gate: 2, skip: 0.15 }, gain: 0.36, rev: 0.35, pan: 0.4 },
      { id: 'flauta', voice: 'flauta', lo: 74, hi: 91, min: 3, counter: 'larga', gain: 0.4, rev: 0.5, pan: -0.3 },
      { id: 'bajo', voice: 'contrabajo', lo: 33, min: 1, bass: 'larga', gain: 0.7 },
    ], drums: { 2: { timbalgrave: 'x.......o.......' }, 3: { timbalgrave: 'x.....x.o.......', aro: '....o.......o.oo' }, 4: { timbalgrave: 'x..x..x.x..x.xxx', aro: 'x.o.x.o.x.o.x.oo' } }, dg: 0.7,
  },
  espacio: {
    name: 'espacial', bpm: [72, 92], modes: { lidio: 3, menor: 1 }, a: { lidio: ['I II I II', 'Imaj7 II vi II'], menor: ['i VI III VII', 'i9 VImaj7 i9 iv7'] }, b: { lidio: ['vi II I I', 'iii vi II I'], menor: ['VI VII i i'] }, human: 0.5, wet: 1.4, room: 1.1,
    mel: { voice: 'silbido', lo: 69, hi: 88, r: 'lenta', rb: 'media', rest: 0.2, rev: 0.6, echo: 0.4, gain: 0.5, alt: 'campana' },
    layers: [
      { id: 'nebulosa', voice: 'almohadilla', lo: 48, min: 1, pad: true, gain: 0.8, rev: 0.5 },
      { id: 'estrellas', voice: 'arpegio', lo: 67, min: 2, arp: { rate: 0.25, order: 'subebaja', oct: 2, gate: 0.7 }, gain: 0.24, rev: 0.45, echo: 0.4, pan: 0.45 },
      { id: 'cristal', voice: 'campana', lo: 79, min: 3, arp: { rate: 1.5, order: 'azar', oct: 1, gate: 2, skip: 0.3 }, gain: 0.22, rev: 0.7, pan: -0.45 },
      { id: 'bajo', voice: 'bajosub', lo: 31, min: 1, bass: 'larga', gain: 0.75 },
    ], drums: { 3: { bombo808: 'x.......x.......', platillo: '..o...o...o...o.' }, 4: { bombo808: 'x..x....x.......', cajasuave: '....x.......x...', platillo: 'x.o.x.o.x.o.x.oo' } }, dg: 0.5,
  },
  oceano: {
    name: 'submarina', bpm: [92, 108], modes: { mayor: 2, lidio: 1 }, beats: 3, a: { mayor: ['Imaj7 IVmaj7 Imaj7 V', 'I iii IV iv', 'Imaj7 vi7 IVmaj7 V'], lidio: ['I II I vii'] }, b: { mayor: ['vi iii IV V', 'IVmaj7 iii7 ii7 V'], lidio: ['vi II I I'] }, human: 0.9, wet: 1.2,
    mel: { voice: 'vibrafono', lo: 69, hi: 88, r: 'vals', rb: 'valsviva', rev: 0.45, echo: 0.2, gain: 0.66, alt: 'ocarina' },
    layers: [
      { id: 'arpa', voice: 'arpa', lo: 53, min: 1, arp: { rate: 0.5, order: [0, 2, 3, 4, 3, 2], oct: 2, gate: 2.2 }, gain: 0.58, rev: 0.4, pan: 0.3 },
      { id: 'agua', voice: 'almohadilla2', lo: 57, min: 1, pad: true, gain: 0.45, rev: 0.5, chorus: true, pan: -0.2 },
      { id: 'marimba', voice: 'marimba', lo: 60, min: 3, comp: [[1, 0.4], [2, 0.4]], size: 3, gain: 0.45, rev: 0.25, pan: -0.35 },
      { id: 'bajo', voice: 'contrabajo', lo: 36, min: 1, bass: 'vals', gain: 0.75 },
    ], drums: { 3: { maraca: 'x...o...o...', triangulito: 'x...........' }, 4: { maraca: 'x.o.x.o.x.o.', triangulito: 'x...........', bombo: 'o...........' } }, dg: 0.4,
  },
  rock: {
    name: 'rock', bpm: [122, 150], modes: { menor: 3, mixolidio: 2 }, a: { menor: ['i VI III VII', 'i VII VI VII', 'i III VII IV'], mixolidio: ['I bVII IV I', 'I IV bVII IV'] }, b: { menor: ['VI VII i i', 'iv VI III VII'], mixolidio: ['IV bVII I I', 'v IV I I'] }, human: 0.6, wet: 0.4,
    mel: { voice: 'solista', lo: 62, hi: 83, r: 'viva', rb: 'media', rev: 0.25, echo: 0.22, gain: 0.75 },
    layers: [
      { id: 'guitarra izq.', voice: 'distorsion', lo: 40, min: 2, power: [[0, 0.9], [1, 0.45], [1.5, 0.45], [2, 0.9], [3, 0.45], [3.5, 0.45]], gain: 0.55, pan: -0.65, rev: 0.06 },
      { id: 'guitarra der.', voice: 'distorsion', lo: 40, min: 2, power: [[0, 1.4], [1.5, 1.4], [3, 0.9]], gain: 0.5, pan: 0.65, rev: 0.06 },
      { id: 'limpia', voice: 'guitarra', lo: 57, min: 1, arp: { rate: 0.5, order: 'subebaja', oct: 1, gate: 1.4 }, gain: 0.42, rev: 0.25, pan: 0.25 },
      { id: 'bajo', voice: 'bajo', lo: 28, min: 1, bass: 'corcheas', gain: 0.85 },
    ], drums: ROCK, dg: 0.95,
  },
  metal: {
    name: 'metal', bpm: [160, 184], modes: { frigio: 2, armonica: 2 }, a: DARK, b: { frigio: ['VI VII i bII'], armonica: ['iv VI bII V'] }, human: 0.3, wet: 0.35,
    mel: { voice: 'solista', lo: 64, hi: 86, r: 'viva', rb: 'rapida', rev: 0.25, echo: 0.2, gain: 0.7 },
    layers: [
      { id: 'guitarra izq.', voice: 'distorsion', lo: 40, min: 1, power: [[0, 0.22], [0.25, 0.22], [0.5, 0.45], [1, 0.22], [1.25, 0.22], [1.5, 0.45], [2, 0.22], [2.25, 0.22], [2.5, 0.45], [3, 0.45], [3.5, 0.45]], gain: 0.6, pan: -0.7, rev: 0.04 },
      { id: 'guitarra der.', voice: 'distorsion', lo: 40, min: 2, power: [[0, 0.22], [0.25, 0.22], [0.5, 0.45], [1, 0.22], [1.25, 0.22], [1.5, 0.45], [2, 1.8]], gain: 0.55, pan: 0.7, rev: 0.04 },
      { id: 'bajo', voice: 'bajo', lo: 28, min: 1, bass: 'galope', gain: 0.8 },
    ], drums: { 2: { bombo: 'x..xx..xx..xx..x', caja: '....x.......x...', platillo: 'x...x...x...x...' }, 3: { bombo: 'x.xxx.xxx.xxx.xx', caja: '....x.......x...', platillo: 'x.x.x.x.x.x.x.x.' }, 4: { bombo: 'xxxxxxxxxxxxxxxx', caja: '....x.......x.oo', abierto: 'x...x...x...x...' } }, dg: 0.9,
  },
  balada: {
    name: 'balada', bpm: [64, 78], modes: { mayor: 3, menor: 2 }, a: { mayor: ['I V/3 vi IV', 'I iii IV iv'], menor: ['i VI III VII', 'i v VI iv'] }, b: POP_B, human: 1.2, wet: 0.9,
    mel: { voice: 'chelo', lo: 57, hi: 77, r: 'lenta', rb: 'media', rev: 0.35, gain: 0.85, alt: 'piano' },
    layers: [
      { id: 'guitarra', voice: 'guitarra', lo: 50, min: 1, arp: { rate: 0.5, order: [0, 2, 3, 4, 3, 2, 3, 2], oct: 2, gate: 2 }, gain: 0.6, rev: 0.25, pan: 0.3 },
      { id: 'piano', voice: 'piano', lo: 58, min: 2, comp: [[0, 1.9], [2, 1.9]], size: 3, gain: 0.42, rev: 0.3, pan: -0.25 },
      { id: 'cuerdas', voice: 'cuerdas', lo: 60, min: 3, pad: true, gain: 0.42, rev: 0.45 },
      { id: 'bajo', voice: 'bajosub', lo: 33, min: 2, bass: 'balada', gain: 0.75 },
    ], drums: { 3: { bombo: 'x.......x.o.....', aro: '....x.......x...', platillo: 'x.o.x.o.x.o.x.o.' }, 4: { bombo: 'x.....o.x.o.....', caja: '....x.......x...', platillo: 'x.o.x.o.x.o.x.o.' } }, dg: 0.6,
  },
  tienda: {
    name: 'bossa de tienda', bpm: [116, 134], modes: { mayor: 1 }, a: { mayor: ['Imaj7 vi7 ii7 V7', 'Imaj9 #idim7 ii7 V9', 'Imaj7 II7 ii7 V7'] }, b: { mayor: ['IVmaj7 iv6 iii7 VI7b9 ii7 V13 Imaj7 V7', 'vi7 II7 ii7 V7'] }, human: 0.8, wet: 0.5,
    mel: { voice: 'silbido', lo: 67, hi: 85, r: 'media', rb: 'viva', rest: 0.18, rev: 0.25, gain: 0.7, alt: 'marimba' },
    layers: [
      { id: 'guitarra', voice: 'nylon', lo: 55, min: 1, comp: [[0, 0.9], [1.5, 0.4], [2, 0.9], [3.5, 0.4]], size: 4, strum: 0.006, gain: 0.62, rev: 0.18, pan: -0.25 },
      { id: 'vibrafono', voice: 'vibrafono', lo: 60, min: 3, comp: [[0.5, 1.4], [2.5, 1.4]], size: 3, gain: 0.35, rev: 0.3, pan: 0.35 },
      { id: 'bajo', voice: 'contrabajo', lo: 33, min: 1, bass: 'bossa', gain: 0.95 },
    ], drums: BOSSA, dg: 0.5,
  },
  misterio: {
    name: 'misterio', bpm: [84, 104], modes: { armonica: 3, dorico: 1 }, a: { armonica: ['i i iv V', 'i bVI i V', 'i iv viidim7 i'], dorico: ['i IV i IV'] }, b: { armonica: ['VI iv V V', 'iv i bII V'], dorico: ['VII IV i i'] }, human: 0.8, wet: 0.8, swing: 0.06,
    mel: { voice: 'vibrafono', lo: 64, hi: 83, r: 'media', rb: 'viva', rest: 0.25, rev: 0.4, echo: 0.15, gain: 0.7, alt: 'clarinete', chroma: 0.12 },
    layers: [
      { id: 'pizzicato', voice: 'pizzicato', lo: 55, min: 1, comp: [[0.5, 0.3], [1.5, 0.3], [2.5, 0.3], [3.5, 0.3]], size: 3, gain: 0.55, rev: 0.25, pan: -0.35 },
      { id: 'celesta', voice: 'cajita', lo: 74, min: 2, arp: { rate: 0.5, order: 'azar', oct: 1, gate: 1, skip: 0.5 }, gain: 0.26, rev: 0.45, pan: 0.4 },
      { id: 'cuerdas', voice: 'cuerdas', lo: 57, min: 3, pad: true, gain: 0.32, rev: 0.4 },
      { id: 'contrabajo', voice: 'contrabajo', lo: 33, min: 1, bass: 'sigilo', gain: 0.95 },
    ], drums: { 2: { aro: '....o.......o...' }, 3: { aro: '....x.....o.x...', platillo: 'x...o...x...o...' }, 4: { aro: '....x.....o.x..o', platillo: 'x.o.x.o.x.o.x.o.', bombo: 'x.....o.x.......' } }, dg: 0.5,
  },
  desierto: {
    name: 'desierto', bpm: [92, 108], modes: { arabe: 1 }, a: { arabe: ['I bII I bII', 'I I bII I', 'I iv bII I'] }, b: { arabe: ['iv bII I I', 'bvii bII I I'] }, human: 0.8, wet: 0.7,
    mel: { voice: 'flauta', lo: 64, hi: 83, r: 'viva', rb: 'rapida', rest: 0.12, rev: 0.35, echo: 0.15, gain: 0.8, alt: 'nylon' },
    layers: [
      { id: 'laud', voice: 'nylon', lo: 50, min: 1, ost: { rate: 0.5, steps: [0, 2, 1, 2, 0, 2, 1, 0] }, gain: 0.6, rev: 0.2, pan: -0.3 },
      { id: 'zumbido', voice: 'chelo', lo: 45, min: 1, drone: [0, 7], gain: 0.36, rev: 0.35 },
      { id: 'cuerdas', voice: 'cuerdas', lo: 62, hi: 82, min: 4, counter: 'octava', gain: 0.36, rev: 0.35, pan: 0.3 },
      { id: 'bajo', voice: 'contrabajo', lo: 33, min: 2, bass: 'marcha', gain: 0.8 },
    ], drums: { 2: { conga: 'x..x..x...x.....', maraca: 'o.o.o.o.o.o.o.o.' }, 3: { conga: 'x..x..x.x..x....', congaaguda: '..o..o....o..oo.', maraca: 'xoxoxoxoxoxoxoxo' }, 4: { conga: 'x..x..x.x..x..x.', congaaguda: '.o.oo..o.oo.oo.o', timbalgrave: 'x.......x.......', palmas: '....x.......x...' } }, dg: 0.75,
  },
  trap: {
    name: 'trap', bpm: [134, 148], modes: { menor: 2, frigio: 1, armonica: 1 }, a: { menor: ['i i VI VI', 'i VI iv v'], frigio: ['i bII i bII', 'i i bII bII'], armonica: ['i i VI V'] }, b: { menor: ['iv iv i V'], frigio: ['VI bII i i'], armonica: ['iv iv V V'] }, human: 0.2, wet: 0.7,
    mel: { voice: 'campana', lo: 67, hi: 84, r: 'media', rb: 'viva', rest: 0.2, rev: 0.35, echo: 0.25, gain: 0.46, alt: 'piano' },
    layers: [
      { id: 'colchon', voice: 'almohadilla', lo: 50, min: 1, pad: true, gain: 0.5, rev: 0.4 },
      { id: 'piano', voice: 'piano', lo: 57, min: 3, comp: [[0, 1.8], [2.5, 1.2]], size: 3, gain: 0.4, rev: 0.35, pan: 0.2 },
      { id: 'bajo', voice: 'bajosub', lo: 28, min: 2, bass: 'ocho', gain: 1 },
    ], drums: { 2: { bombo808: 'x.........x.....', palmas: '........x.......' }, 3: { bombo808: 'x.....x...x.....', palmas: '........x.......', platillo: 'x.x.x.x.x.xxx.x.' }, 4: { bombo808: 'x..x..x...x..x..', palmas: '........x.......', caja: '........x.....-o', platillo: 'x.xxx.x.xxx.xxxx', abierto: '......x.........' } }, dg: 0.85, rolls: true,
  },
  funk: {
    name: 'funk', bpm: [102, 116], modes: { dorico: 3, mixolidio: 1 }, a: { dorico: ['i7 IV9 i7 IV9', 'i9 i9 IV13 IV13'], mixolidio: ['I9 I9 IV9 I9'] }, b: { dorico: ['VIImaj7 IV9 i7 i7', 'IIImaj7 IV9 i7 V7'], mixolidio: ['IV9 bVII9 I9 I9'] }, human: 0.5, wet: 0.4, swing16: 0.04,
    mel: { voice: 'metales', lo: 60, hi: 79, r: 'viva', rb: 'rapida', rest: 0.28, rev: 0.2, gain: 0.8, alt: 'organo' },
    layers: [
      { id: 'guitarra', voice: 'guitarra', lo: 60, min: 1, comp: [[0, 0.12], [0.75, 0.12], [1, 0.2], [1.75, 0.12], [2.5, 0.12], [2.75, 0.12], [3, 0.2], [3.75, 0.12]], size: 3, strum: 0.004, gain: 0.55, rev: 0.08, pan: 0.45 },
      { id: 'organo', voice: 'organo', lo: 57, min: 2, comp: [[0, 1.3], [2.5, 1.3]], size: 4, gain: 0.32, rev: 0.15, pan: -0.35 },
      { id: 'vientos', voice: 'metales', lo: 62, min: 4, comp: [[1.5, 0.25], [3.25, 0.25], [3.5, 0.4]], size: 3, gain: 0.42, rev: 0.2 },
      { id: 'bajo', voice: 'bajo', lo: 28, min: 1, bass: 'funk', gain: 0.95 },
    ], drums: { 2: { bombo: 'x.....o.x.o.....', caja: '....x.......x...', platillo: 'x.x.x.x.x.x.x.x.' }, 3: { bombo: 'x.x...o...x..o..', caja: '....x..-.-..x..-', platillo: 'xoxoxoxoxoxoxoxo' }, 4: { bombo: 'x.x...o...x..o.o', caja: '....x..-.-.-x..-', platillo: 'xoxoxoxoxoxoxo.o', abierto: '..............x.' } }, dg: 0.85,
  },
  disco: {
    name: 'disco', bpm: [114, 124], modes: { menor: 3, mayor: 1 }, a: { menor: ['i7 iv7 VII IIImaj7', 'i VI iv V'], mayor: ['I vi ii V', 'IVmaj7 V iii7 vi7'] }, b: { menor: ['VImaj7 VII i7 i7', 'iv7 VII III VI'], mayor: ['ii V iii vi'] }, human: 0.4, wet: 0.6,
    mel: { voice: 'cuerdas', lo: 65, hi: 86, r: 'viva', rb: 'viva', rev: 0.35, gain: 0.95, alt: 'solista' },
    layers: [
      { id: 'guitarra', voice: 'guitarra', lo: 60, min: 1, comp: [[0.5, 0.15], [0.75, 0.15], [1.5, 0.15], [1.75, 0.15], [2.5, 0.15], [2.75, 0.15], [3.5, 0.15], [3.75, 0.15]], size: 3, strum: 0.004, gain: 0.5, rev: 0.1, pan: 0.4 },
      { id: 'piano', voice: 'rhodes', lo: 55, min: 2, comp: [[0, 1.4], [1.5, 0.9], [3, 0.9]], size: 4, gain: 0.5, rev: 0.2, pan: -0.3, chorus: true },
      { id: 'metales', voice: 'metales', lo: 62, min: 4, comp: [[0, 0.3], [1.5, 0.3], [3.5, 0.3]], size: 3, gain: 0.4, rev: 0.25 },
      { id: 'bajo', voice: 'bajo', lo: 28, min: 1, bass: 'octavas', gain: 0.9 },
    ], drums: HOUSE, dg: 0.85,
  },
  nana: {
    name: 'nana', bpm: [84, 98], modes: { mayor: 1 }, beats: 3, a: { mayor: ['I IV I V', 'I V/3 vi IV', 'I iii IV I'] }, b: { mayor: ['IV I V I', 'vi iii IV V'] }, human: 1, wet: 1,
    mel: { voice: 'cajita', lo: 72, hi: 88, r: 'vals', rb: 'vals', rev: 0.45, gain: 0.78 },
    layers: [
      { id: 'arrullo', voice: 'almohadilla2', lo: 55, min: 1, pad: true, gain: 0.45, rev: 0.5 },
      { id: 'arpa', voice: 'arpa', lo: 53, min: 2, arp: { rate: 1, order: [0, 2, 3], oct: 2, gate: 1.8 }, gain: 0.42, rev: 0.4, pan: 0.3 },
      { id: 'bajo', voice: 'bajosub', lo: 36, min: 2, bass: 'larga', gain: 0.5 },
    ],
  },
  vals: {
    name: 'vals', bpm: [132, 156], modes: { mayor: 2, armonica: 2 }, beats: 3, a: { mayor: ['I I V7 I', 'I vi ii V7', 'I IV V7 I'], armonica: ['i i V7 i', 'i iv V7 i', 'i VI iv V7'] }, b: { mayor: ['IV I V7 I', 'ii V7 iii vi ii V7 I I'], armonica: ['iv i V7 i', 'III VII VI V7'] }, human: 1, wet: 0.9,
    mel: { voice: 'cuerdas', lo: 65, hi: 86, r: 'vals', rb: 'valsviva', rev: 0.35, gain: 1.05, alt: 'clarinete' },
    layers: [
      { id: 'acompañamiento', voice: 'pizzicato', lo: 55, min: 1, comp: [[1, 0.5], [2, 0.5]], size: 3, gain: 0.6, rev: 0.3, pan: -0.25 },
      { id: 'arpa', voice: 'arpa', lo: 60, min: 3, arp: { rate: 0.5, order: 'subebaja', oct: 2, gate: 1.4 }, gain: 0.32, rev: 0.35, pan: 0.4 },
      { id: 'flauta', voice: 'flauta', lo: 74, hi: 91, min: 4, counter: 'tercera', gain: 0.38, rev: 0.4, pan: 0.25 },
      { id: 'bajo', voice: 'contrabajo', lo: 33, min: 1, bass: 'vals', gain: 0.9 },
    ], drums: { 4: { timbalgrave: 'x...........', triangulito: '....x...x...' } }, dg: 0.45,
  },
  circo: {
    name: 'circo', bpm: [144, 168], modes: { mayor: 2, armonica: 1 }, a: { mayor: ['I V7 V7 I', 'I #idim7 V7 I'], armonica: ['i V7 V7 i'] }, b: { mayor: ['IV I II7 V7', 'vi III7 vi V7'], armonica: ['iv i V7 i'] }, human: 0.4, wet: 0.45,
    mel: { voice: 'acordeon', lo: 67, hi: 88, r: 'viva', rb: 'rapida', rev: 0.2, gain: 1, chroma: 0.25, alt: 'clarinete' },
    layers: [
      { id: 'chin', voice: 'acordeon', lo: 57, min: 1, comp: [[1, 0.35], [3, 0.35]], size: 3, gain: 0.5, rev: 0.15, pan: -0.3 },
      { id: 'xilofono', voice: 'marimba', lo: 76, hi: 95, min: 3, counter: 'eco', gain: 0.36, rev: 0.2, pan: 0.35 },
      { id: 'tuba', voice: 'metales', lo: 33, min: 1, bass: 'alterno', gain: 0.75 },
    ], drums: { 1: { bombo: 'x.......x.......', platillo: '....x.......x...' }, 3: { bombo: 'x.......x.......', caja: '....x..o....x.oo', platillo: '....x.......x...' }, 4: { bombo: 'x.......x.......', caja: '..o.x.oo..o.x.oo', crash: 'x...............', platillo: '....x.......x...' } }, dg: 0.7,
  },
  reggae: {
    name: 'reggae', bpm: [72, 84], modes: { menor: 2, mayor: 2 }, a: { menor: ['i iv i iv', 'i VII VI VII'], mayor: ['I IV I V', 'I vi IV V'] }, b: { menor: ['VI VII i i'], mayor: ['IV V I I', 'ii V I vi'] }, swing16: 0.06, human: 0.7, wet: 0.7,
    mel: { voice: 'organo', lo: 62, hi: 80, r: 'media', rb: 'viva', rest: 0.25, rev: 0.25, echo: 0.4, gain: 0.62, alt: 'metales' },
    layers: [
      { id: 'skank', voice: 'guitarra', lo: 60, min: 1, comp: [[0.5, 0.16], [1.5, 0.16], [2.5, 0.16], [3.5, 0.16]], size: 3, strum: 0.004, gain: 0.7, rev: 0.15, echo: 0.12, pan: 0.35 },
      { id: 'burbuja', voice: 'organo', lo: 55, min: 2, comp: [[0.5, 0.2], [0.75, 0.15], [1.5, 0.2], [1.75, 0.15], [2.5, 0.2], [2.75, 0.15], [3.5, 0.2], [3.75, 0.15]], size: 3, gain: 0.3, rev: 0.12, pan: -0.35 },
      { id: 'bajo', voice: 'bajosub', lo: 31, min: 1, bass: 'reggae', gain: 1.05 },
    ], drums: { 2: { bombo: '........x.......', aro: '........x.......', platillo: 'x.o.x.o.x.o.x.o.' }, 4: { bombo: '........x.......', aro: '........x.....-.', platillo: 'x.ooxoo.x.ooxoo.', abierto: '..............o.' } }, dg: 0.8,
  },
  dnb: {
    name: 'drum and bass', bpm: [168, 174], modes: { menor: 3, dorico: 1 }, a: { menor: ['i VI III VII', 'i9 VImaj7 iv9 v7'], dorico: ['i9 IV9 i9 VII'] }, b: { menor: ['VI VII i i', 'iv VI VII i'], dorico: ['III VII IV i'] }, human: 0, wet: 0.8, pump: 0.25,
    mel: { voice: 'silbido', lo: 67, hi: 86, r: 'lenta', rb: 'media', rest: 0.15, rev: 0.45, echo: 0.35, gain: 0.6, alt: 'solista' },
    layers: [
      { id: 'colchon', voice: 'almohadilla', lo: 55, min: 1, pad: true, gain: 0.7, rev: 0.45, duck: 0.6 },
      { id: 'arpegio', voice: 'arpegio', lo: 62, min: 3, arp: { rate: 0.5, order: 'subebaja', oct: 2, gate: 0.8 }, gain: 0.34, rev: 0.3, echo: 0.3, pan: 0.35 },
      { id: 'bajo', voice: 'bajosintetico', lo: 28, min: 2, bass: 'roto', gain: 0.95, duck: 0.4 },
    ], drums: { 2: { platillo: 'x.o.x.o.x.o.x.o.', bombo: 'x...............' }, 3: { bombo: 'x.........x.....', caja: '....x.......x...', platillo: 'x.x.x.x.x.x.x.x.' }, 4: { bombo: 'x.........xo....', caja: '....x..-.-..x..-', platillo: 'xoxoxoxoxoxoxoxo', abierto: '......x.........' } }, dg: 0.9,
  },
  tropical: {
    name: 'tropical', bpm: [100, 112], modes: { mayor: 3, menor: 1 }, a: { mayor: ['IV V vi I', 'I V vi IV', 'vi IV I V'], menor: ['VI VII i III'] }, b: { mayor: ['IV I V vi', 'ii vi IV V'], menor: ['iv VI i VII'] }, human: 0.4, wet: 0.6, pump: 0.3,
    mel: { voice: 'marimba', lo: 67, hi: 86, r: 'viva', rb: 'rapida', rest: 0.1, rev: 0.25, echo: 0.22, gain: 0.95, alt: 'silbido' },
    layers: [
      { id: 'ukelele', voice: 'nylon', lo: 60, min: 1, comp: [[0, 0.6], [1, 0.4], [1.5, 0.4], [2.5, 0.4], [3, 0.4], [3.5, 0.4]], strum: 0.01, size: 4, gain: 0.45, rev: 0.15, pan: -0.35 },
      { id: 'brisa', voice: 'almohadilla2', lo: 57, min: 2, pad: true, gain: 0.45, rev: 0.4, duck: 1 },
      { id: 'bajo', voice: 'bajosintetico', lo: 31, min: 2, bass: 'dembow', gain: 0.8, duck: 0.5 },
    ], drums: { 2: { bombo: 'x...x...x...x...', maraca: 'xoxoxoxoxoxoxoxo' }, 3: { bombo: 'x...x...x...x...', palmas: '....x.......x...', maraca: 'xoxoxoxoxoxoxoxo', conga: '...o..o....o..o.' }, 4: { bombo: 'x...x...x...x...', palmas: '....x.......x...', abierto: '..x...x...x...x.', congaaguda: 'o..o..o.o..o..o.' } }, dg: 0.75,
  },
  victoria: {
    name: 'victoria', bpm: [118, 132], modes: { mayor: 1 }, a: { mayor: ['I bVI bVII I', 'I IV V I'] }, b: { mayor: ['IV V vi V', 'bVI bVII I I'] }, human: 0.3, wet: 0.8, short: true,
    mel: { voice: 'metales', lo: 64, hi: 82, r: 'viva', rb: 'viva', rev: 0.35, gain: 1 },
    layers: [
      { id: 'cuerdas', voice: 'cuerdas', lo: 60, min: 1, pad: true, gain: 0.6, rev: 0.4 },
      { id: 'arpa', voice: 'arpa', lo: 64, min: 1, arp: { rate: 0.25, order: 'sube', oct: 2, gate: 1.4 }, gain: 0.42, rev: 0.35, pan: 0.35 },
      { id: 'trombones', voice: 'metales', lo: 50, min: 2, comp: [[0, 0.9], [1.5, 0.4], [2, 1.8]], size: 3, gain: 0.45, rev: 0.3, pan: -0.25 },
      { id: 'bajo', voice: 'chelo', lo: 36, min: 1, bass: 'marcha', gain: 0.8, rev: 0.2 },
    ], drums: { 1: { timbalgrave: 'x.....x.x.......', caja: 'x.o-x.o-x.o-x.oo', crash: 'x...............' } }, dg: 0.7,
  },
  granja: {
    name: 'campestre', bpm: [104, 124], modes: { mayor: 2, mixolidio: 1 }, a: { mayor: ['I IV I V', 'I vi IV V', 'I V IV I'], mixolidio: ['I bVII IV I'] }, b: { mayor: ['IV I V I', 'vi IV I V'], mixolidio: ['IV I bVII I'] }, human: 0.9, wet: 0.45,
    mel: { voice: 'silbido', lo: 67, hi: 85, r: 'media', rb: 'viva', rev: 0.2, gain: 0.72, alt: 'acordeon' },
    layers: [
      { id: 'guitarra', voice: 'guitarra', lo: 52, min: 1, comp: [[0.5, 0.45], [1, 0.45], [1.5, 0.45], [2.5, 0.45], [3, 0.45], [3.5, 0.45]], strum: 0.012, size: 4, gain: 0.5, rev: 0.12, pan: -0.35 },
      { id: 'banjo', voice: 'koto', lo: 62, min: 3, arp: { rate: 0.25, order: [0, 2, 3, 1, 2, 3, 0, 2], oct: 1, gate: 1 }, gain: 0.28, rev: 0.12, pan: 0.4 },
      { id: 'bajo', voice: 'contrabajo', lo: 33, min: 1, bass: 'alterno', gain: 0.95 },
    ], drums: { 2: { bombo: 'x.......x.......', cajasuave: '....o.......o...' }, 3: { bombo: 'x.......x.......', cajasuave: '..o.x.o...o.x.o.', maraca: 'x.o.x.o.x.o.x.o.' }, 4: { bombo: 'x.......x.......', cajasuave: '-.o.x.o--.o.x.o-', palmas: '....x.......x...' } }, dg: 0.6,
  },
};

// Patrones de bajo por compás: [pulso, duración, nota] con r raíz, o octava, 5 quinta, 3 tercera, 7 séptima y a nota de paso
export const BASSES = {
  larga: [[0, 4, 'r']], octavas: [[0, 0.45, 'r'], [0.5, 0.45, 'o'], [1, 0.45, 'r'], [1.5, 0.45, 'o'], [2, 0.45, 'r'], [2.5, 0.45, 'o'], [3, 0.45, 'r'], [3.5, 0.45, 'o']],
  corcheas: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i / 2, 0.42, i === 7 ? '5' : 'r']), galope: [0, 1, 2, 3].flatMap((i) => [[i, 0.42, 'r'], [i + 0.5, 0.2, 'r'], [i + 0.75, 0.2, i === 3 ? '5' : 'r']]),
  marcha: [[0, 0.9, 'r'], [2, 0.9, '5'], [3, 0.45, 'r'], [3.5, 0.45, 'a']], perezoso: [[0, 1.6, 'r'], [1.75, 0.6, 'r'], [2.5, 1, '5'], [3.5, 0.45, 'a']], contratiempo: [[0.5, 0.4, 'r'], [1.5, 0.4, 'r'], [2.5, 0.4, 'r'], [3.5, 0.4, 'o']],
  caminante: null, dembow: [[0, 0.7, 'r'], [0.75, 0.6, 'r'], [1.5, 0.45, '5'], [2, 0.7, 'r'], [2.75, 0.6, 'o'], [3.5, 0.45, '5']], tumbao: [[1.5, 0.9, '5'], [3, 0.95, 'n']],
  alterno: [[0, 0.8, 'r'], [2, 0.8, '5']], vals: [[0, 0.9, 'r']], balada: [[0, 1.4, 'r'], [1.5, 0.45, 'r'], [2, 1.4, '5'], [3.5, 0.45, 'a']], bossa: [[0, 1.4, 'r'], [1.5, 0.45, '5'], [2, 1.4, '5'], [3.5, 0.45, 'r']],
  sigilo: [[0, 0.45, 'r'], [1, 0.45, '3'], [2, 0.45, '5'], [3, 0.45, '3'], [3.5, 0.3, 'a']], ocho: [[0, 1.4, 'r'], [1.5, 0.9, 'r'], [2.5, 1.4, 'o']], funk: [[0, 0.4, 'r'], [0.75, 0.2, 'r'], [1.5, 0.3, 'o'], [2, 0.2, '7'], [2.5, 0.3, 'r'], [3.25, 0.2, '5'], [3.5, 0.4, 'a']],
  reggae: [[0, 0.7, 'r'], [1, 0.45, 'r'], [1.5, 0.45, '3'], [2, 0.9, '5'], [3.5, 0.45, 'r']], roto: [[0, 1.4, 'r'], [1.75, 0.6, 'r'], [2.5, 1.2, 'o']],
};

// Células rítmicas de melodía por compás (negativo = silencio)
export const RHYTHMS = {
  lenta: [[2, 2], [3, 1], [2, 1, 1], [1.5, 0.5, 2], [1, 3], [1, 1, 2], [2.5, 0.5, 1]], media: [[1, 1, 1, 1], [1.5, 0.5, 1, 1], [1, 0.5, 0.5, 2], [0.5, 0.5, 1, 2], [1, 1, 2], [-0.5, 0.5, 1, 1, 1], [1.5, 1.5, 1], [0.75, 0.75, 0.5, 2], [1.5, 0.5, 2]],
  viva: [[0.5, 0.5, 0.5, 0.5, 1, 1], [0.75, 0.75, 0.5, 1, 1], [0.5, 1, 0.5, 0.5, 0.5, 1], [-0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 1], [1, 0.5, 0.5, 0.5, 0.5, 1], [0.75, 0.75, 0.5, 0.5, 0.5, 1], [1.5, 0.5, 0.5, 0.5, 1], [0.5, 0.5, 1, 0.5, 0.5, 1]],
  rapida: [[0.25, 0.25, 0.5, 0.5, 0.5, 1, 1], [0.5, 0.25, 0.25, 0.5, 0.5, 0.5, 0.5, 1], [0.75, 0.25, 0.5, 0.5, 0.75, 0.25, 1], [0.75, 0.75, 0.5, 0.25, 0.25, 0.5, 1], [0.5, 0.25, 0.25, 0.5, 0.25, 0.25, 0.5, 0.5, 1], [0.25, 0.25, 0.25, 0.25, 0.5, 0.5, 0.5, 0.5, 1]],
  vals: [[1, 1, 1], [2, 1], [1.5, 0.5, 1], [1, 0.5, 0.5, 1], [2.5, 0.5], [1, 2]], valsviva: [[0.5, 0.5, 0.5, 0.5, 1], [1, 0.5, 0.5, 0.5, 0.5], [0.5, 0.5, 1, 1], [1.5, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5, 0.5, 0.5]],
};

// Programa General MIDI de cada voz, para abrir la partitura en cualquier secuenciador
export const GM = {
  pulso: 80, pulso25: 80, pulso12: 80, triangulo: 38, piano: 0, rhodes: 4, campana: 14, cajita: 10, marimba: 12, vibrafono: 11, guitarra: 25, nylon: 24, arpa: 46, koto: 107, distorsion: 30, bajo: 33, bajosub: 39, contrabajo: 32, acido: 87, bajosintetico: 38,
  cuerdas: 48, pizzicato: 45, chelo: 42, metales: 61, coro: 52, flauta: 73, ocarina: 79, clarinete: 71, acordeon: 21, almohadilla: 89, almohadilla2: 88, supersierra: 81, solista: 81, arpegio: 84, organo: 16, silbido: 78,
};
export const GM_DRUMS = { bombo: 36, bombo808: 35, bombo8: 36, caja: 38, cajasuave: 38, caja8: 40, aro: 37, platillo: 42, platillo8: 42, abierto: 46, crash: 49, ride: 51, palmas: 39, timbal: 47, timbalgrave: 41, maraca: 70, conga: 64, congaaguda: 63, cencerro: 56, claves: 75, triangulito: 81 };
