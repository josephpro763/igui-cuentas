// Conceptos que son una combinación de otros. Lo que aprende Igui con «aprende que un … es …»
// se guarda con esta misma forma: { nombres | names en inglés, categoría, petición }
const c = (id, color) => (color ? { id, color } : { id });

export const RECIPES = {
  gatoBotas: ['gato con botas | puss in boots', 'personaje', { id: 'gato', color: '#e89a4a', llevar: [c('sombreroVaquero', '#3a2f45'), c('capa', '#c8323c')], sostener: [c('espada')] }],
  caperucita: ['caperucita roja, caperucita | little red riding hood', 'personaje', { id: 'nina', color: '#d63f34', llevar: [c('capa', '#d63f34'), c('lazo', '#d63f34')], sostener: [c('manzana')] }, 'f'],
  mosquetero: ['mosquetero | musketeer', 'personaje', { id: 'hombre', color: '#3a5fb8', opciones: { arriba: { tipo: 'camisa' }, pies: { tipo: 'botas', color: '#5a3a2c' }, el: { barba: 'perilla' } }, llevar: [c('sombreroVaquero', '#2f4a94'), c('capa', '#3a5fb8')], sostener: [c('espada')] }],
  baloncestista: ['jugador de baloncesto, jugadora de baloncesto, baloncestista, basquetbolista | basketball player', 'personaje', { id: 'futbolista', color: '#f0852d', sostener: [c('baloncesto')] }],
  tenista: ['tenista, jugador de tenis, jugadora de tenis | tennis player', 'personaje', { id: 'futbolista', color: '#f3f0ea', sostener: [c('tenis')] }],
  beisbolista: ['beisbolista, jugador de béisbol | baseball player', 'personaje', { id: 'futbolista', color: '#f3f0ea', llevar: [c('gorra', '#d63f34')], sostener: [c('bate')] }],
  leñador: ['leñador, leñadora | lumberjack, woodcutter', 'personaje', { id: 'hombre', color: '#c8323c', dibujo: 'checker', opciones: { arriba: { tipo: 'camisa' }, abajo: { tipo: 'pantalon', color: '#4a6fa5' }, pies: { tipo: 'botas', color: '#6b4636' }, el: { barba: 'larga', cuerpo: 'fuerte' } }, sostener: [c('hacha')] }],
  cartero: ['cartero, cartera de correos | mailman, postman', 'personaje', { id: 'hombre', color: '#3a74d4', opciones: { arriba: { tipo: 'camisa' }, abajo: { tipo: 'pantalon', color: '#2f4a7a' } }, llevar: [c('gorra', '#2f5aa8')], sostener: [c('carta')] }],
  fotografo: ['fotógrafo, fotógrafa | photographer', 'personaje', { id: 'hombre', color: '#7a8a5a', opciones: { arriba: { tipo: 'chaleco' } }, sostener: [c('camara')] }],
  camarero: ['camarero, camarera, mesero, mesera | waiter, waitress', 'personaje', { id: 'hombre', color: '#33303e', opciones: { arriba: { tipo: 'chaleco' }, abajo: { tipo: 'pantalon', color: '#33303e' }, pies: { tipo: 'zapatos', color: '#23222c' } }, llevar: [c('pajarita')], sostener: [c('cafe')] }],
  cantante: ['cantante, estrella del pop | singer, pop star', 'personaje', { id: 'mujer', color: '#e8479f', opciones: { arriba: { tipo: 'vestido', dibujo: 'estrellas' } }, llevar: [c('gafasSol')], sostener: [c('microfono')] }, 'f'],
  periodista: ['periodista, reportero, reportera | journalist, reporter', 'personaje', { id: 'mujer', color: '#3a74d4', opciones: { arriba: { tipo: 'chaqueta' } }, sostener: [c('microfono')] }, 'f'],
  violinista: ['violinista | violinist', 'personaje', { id: 'hombre', color: '#33303e', opciones: { arriba: { tipo: 'traje' }, pies: { tipo: 'zapatos', color: '#23222c' } }, sostener: [c('violin')] }],
  trompetista: ['trompetista | trumpeter', 'personaje', { id: 'hombre', color: '#8a3f5a', opciones: { arriba: { tipo: 'chaleco' } }, sostener: [c('trompeta')] }],
  baterista: ['baterista, tamborilero, percusionista | drummer', 'personaje', { id: 'musico', sostener: [c('tambor')] }],
  mariachi: ['mariachi, charro | mariachi', 'personaje', { id: 'hombre', color: '#33303e', opciones: { arriba: { tipo: 'traje', color2: '#d8403a' }, pies: { tipo: 'botas', color: '#23222c' }, el: { barba: 'bigote', pelo: '#2b2126' }, piel: 'media' }, llevar: [c('sombreroPaja', '#3a3040')], sostener: [c('guitarra')] }],
  programador: ['programador, programadora, informático, informática, hacker | programmer, hacker, developer', 'personaje', { id: 'joven', color: '#3f8a5a', opciones: { arriba: { tipo: 'sudadera' } }, llevar: [c('auriculares'), c('gafas')], sostener: [c('ordenador')] }],
  ciclista: ['ciclista | cyclist', 'personaje', { id: 'joven', opciones: { arriba: { tipo: 'camiseta' }, abajo: { tipo: 'corto', color: '#33303e' } }, llevar: [c('gorra', '#d63f34')], sobre: c('bicicleta') }],
  skater: ['skater, patinador, patinadora | skater', 'personaje', { id: 'joven', color: '#8a49b8', opciones: { arriba: { tipo: 'sudadera' } }, llevar: [c('gorra', '#f7cb45')], sobre: c('patineta') }],
  surfista: ['surfista, surfero, surfera | surfer', 'personaje', { id: 'joven', color: '#f7cb45', opciones: { arriba: { tipo: 'tirantes' }, abajo: { tipo: 'corto', color: '#38b6c8' }, pies: { tipo: 'descalzo' } }, sobre: c('ola') }],
  turista: ['turista | tourist', 'personaje', { id: 'hombre', color: '#2db7ac', opciones: { arriba: { tipo: 'camisa', dibujo: 'lunares' }, abajo: { tipo: 'corto', color: '#e8d3ac' }, pies: { tipo: 'sandalias', color: '#8a5a3c' } }, llevar: [c('gafasSol'), c('sombreroPaja')], sostener: [c('camara')] }],
  repartidor: ['repartidor, repartidora, mensajero | delivery man, courier', 'personaje', { id: 'hombre', color: '#f0852d', opciones: { arriba: { tipo: 'chaqueta' }, abajo: { tipo: 'pantalon', color: '#35364f' } }, llevar: [c('gorra', '#f0852d')], sostener: [c('caja')] }],
  superheroina: ['superheroína, supermujer | superheroine', 'personaje', { id: 'mujer', color: '#3a74d4', opciones: { arriba: { tipo: 'heroe', color2: '#f7c845' }, pies: { tipo: 'botas', color: '#d63f34' }, edad: 'joven', ella: { peinado: 'ondulado' } }, llevar: [c('antifaz', '#d63f34'), c('capa', '#d63f34')] }, 'f'],
  robinHood: ['robin hood | robin hood', 'personaje', { id: 'arquero', color: '#46a85a', llevar: [c('capa', '#2f7a48')] }],
  reyMago: ['rey mago, reyes magos, mago de oriente | wise man', 'personaje', { id: 'rey', color: '#8a49b8', llevar: [c('barba')], sostener: [c('regalo')] }],
  rodolfo: ['reno de navidad, reno navideño, rodolfo | christmas reindeer', 'animal', { id: 'reno', llevar: [c('narizPayaso'), c('bufanda', '#46a85a')] }],
  gatoSuerte: ['gato de la suerte, maneki neko, gato de la fortuna | lucky cat, maneki neko', 'fantasia', { id: 'gato', color: '#f7f3ea', llevar: [c('collar', '#d63f34')], sostener: [c('moneda')], cara: 'feliz' }],
  patitoGoma: ['patito de goma, pato de goma, patito de baño | rubber duck', 'objeto', { id: 'pato', color: '#ffd23f', material: 'plastico' }],
};
