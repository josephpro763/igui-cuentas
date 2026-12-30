// Ajustes: lo que no hace falta todos los días, en una sola página.
import { mundo, api, oir, enPagina } from './api.js';
import { h, vaciar, boton, pieza, copiar, hace, avisar, fallo, guardar, guardado } from './dom.js';
import { ponerVolumen, verVolumen, sonar } from './sound.js';
import { encabezar } from './gallery.js';

const ir = (a) => () => { location.hash = a; };

export class Ajustes {
  constructor(raiz, { tema }) {
    const e = mundo.estado, vol = h('input', { type: 'range', min: 0, max: 100, step: 5, 'aria-label': 'Volumen', oninput: () => ponerVolumen(Math.max(0.0001, Number(vol.value) / 100)), onchange: () => sonar('api/oir?efecto=moneda') }); vol.value = Math.round(verVolumen() * 100);
    const luz = [['dia', 'De día', 'sol'], ['noche', 'De noche', 'luna']].map(([t, texto, icono]) => ({ t, b: boton({ texto, icono, onclick: () => tema(t) }) })), marca = () => luz.forEach(({ t, b }) => { const si = (document.documentElement.dataset.tema || 'dia') === t; b.classList.toggle('hundido', si); b.setAttribute('aria-pressed', String(si)); }); this.suelta = oir('tema', marca); marca();
    const parado = h('input', { type: 'checkbox', onchange: () => guardar('quieto', parado.checked ? '1' : '') }); parado.checked = guardado('quieto', '') === '1';
    raiz.append(...encabezar('Ajustes', ''), h('div.dos',
      h('div.columna', h('section.bloque', h('h3', 'Colores'), h('div.fila', luz.map((x) => x.b))), h('section.bloque', h('h3', 'Volumen'), vol), h('section.bloque', h('h3', 'Movimiento'), h('label.casilla', parado, h('span', 'Que el taller de arriba se quede quieto')))),
      h('div.columna', h('section.bloque', h('h3', 'Papelera'), h('p', 'Lo que eliminas se puede recuperar.'), h('div', boton({ texto: 'Abrir la papelera', icono: 'papelera', onclick: ir('#papelera') }))),
        enPagina ? h('section.bloque', h('h3', 'Dónde se guardan tus cosas'), h('p', 'En este navegador, dentro de este dispositivo. Descarga lo que quieras conservar: si borras los datos del navegador, se va también.')) : [
          h('section.bloque', h('h3', 'Conectar con Claude'), h('p', 'Para que Claude cree cosas aquí cuando se lo pidas.'), h('div', boton({ texto: 'Ver cómo', onclick: ir('#claude') }))),
          h('section.bloque', h('h3', 'Dónde se guardan tus cosas'), h('code.codigo', e.carpeta), h('div', boton({ texto: 'Abrir la carpeta', icono: 'carpeta', onclick: () => api.mandar('api/carpeta').catch(fallo) }))),
          h('section.bloque', h('h3', 'Apagar Igui'), h('p', 'Tus creaciones no se tocan. Para volver, abre «Igui.cmd».'), h('div', boton({ texto: 'Apagar', onclick: () => api.mandar('api/apagar').then(() => avisar('Buenas noches. Ya puedes cerrar esta página.')).catch(fallo) })))],
        h('p.suave', `Igui ${e.version}`))));
  }
  cerrar() { this.suelta(); }
}

const trozo = (titulo, nota, texto) => h('section.bloque', h('h3', titulo), h('p', nota), h('code.codigo', texto), h('div', boton({ texto: 'Copiar', icono: 'copiar', onclick: () => copiar(texto) })));
/** La puerta por la que entra Claude */
export class Conexion {
  constructor(raiz) {
    this.estado = h('div.fila'); this.suelta = () => {};
    if (enPagina) {
      raiz.append(...encabezar('Conectar con Claude', 'Conéctate una vez y podrás pedirle a Claude cosas como «haz con Igui un gato pirata bailando». Lo que haga saldrá en tus creaciones.', { a: '#ajustes', volver: 'Ajustes' }), this.estado);
      vaciar(this.estado, h('p.suave', 'Buscando tu dirección de conexión…'));
      fetch('/api/cuenta/conector', { credentials: 'same-origin' }).then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then(({ url }) => this.remoto(url)).catch(() => vaciar(this.estado, h('p', 'Esto está disponible en la versión de Igui con cuentas (con servidor). Aquí, en esta página, creas tú.')));
      return;
    }
    const m = mundo.estado.mcp, comillas = (s) => (/\s/.test(s) ? `"${s}"` : s);
    raiz.append(...encabezar('Conectar con Claude', 'Conéctame una vez y podrás pedirle a Claude cosas como «haz con Igui un gato pirata bailando». Lo que haga saldrá en tus creaciones.', { a: '#ajustes', volver: 'Ajustes' }), this.estado, h('div.dos', trozo('Si usas Claude Code', 'Pega esto en una terminal:', `claude mcp add --scope user igui -- ${comillas(m.programa)} ${comillas(m.archivo)}`), trozo('Si usas la aplicación de Claude', 'Entra en Ajustes, Desarrollador, Editar configuración, pega esto en el archivo y vuelve a abrir la aplicación:', JSON.stringify({ mcpServers: { igui: { command: m.programa, args: [m.archivo] } } }, null, 2)), h('details', h('summary', 'Otros programas'), h('div.bloque', h('p', 'Por HTTP, solo desde este ordenador y con el taller abierto:'), h('code.codigo', m.http))))); this.suelta = oir('visitas', () => this.pintar()); this.pintar();
  }
  cerrar() { this.suelta(); }
  // En la web con cuentas: tu dirección secreta para añadir Igui como conector en Claude.
  remoto(url) {
    vaciar(this.estado,
      h('div.columna',
        h('p', 'Esta es tu dirección de conexión. Es secreta: no la compartas con nadie.'),
        h('code.codigo', url),
        h('div.fila', boton({ texto: 'Copiar', icono: 'copiar', onclick: () => copiar(url) }), boton({ texto: 'Generar otra', onclick: () => this.nueva() })),
        h('p', 'En la app de Claude: Ajustes → Conectores → «Añadir conector personalizado», y pega esta dirección.'),
        h('p.suave', 'Necesitas un plan de pago de Claude para añadir conectores personalizados. Si generas otra dirección, la anterior deja de funcionar.')));
  }
  nueva() { fetch('/api/cuenta/conector', { method: 'POST', credentials: 'same-origin' }).then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then(({ url }) => { this.remoto(url); avisar('Dirección nueva lista. La anterior ya no vale.'); }).catch(fallo); }
  pintar() { const v = mundo.estado.visitas; vaciar(this.estado, pieza(v.length ? 'claude_saludar' : 'claude_quieto', { animada: v.length > 0 }), h('div', v.length ? v.map((x) => h('p', `${x.autor} está en el taller`, x.desde && h('span.suave', ` · ${hace(x.desde)}`))) : [h('p', 'Ahora mismo no hay nadie de visita.'), h('p.suave', 'Cuando Claude se conecte, lo verás entrar por la puerta.')])); }
}
