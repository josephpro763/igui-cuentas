// La vista previa: lo que estás creando, en 3D y dándole vueltas, mientras lo escribes o lo eliges.
import { boceto } from './api.js';
import { h, vaciar, lugar, caratula, grande, pieza, quieto } from './dom.js';
import { VisorModelo } from './model-view.js';

export class Muestra {
  constructor(raiz) { this.raiz = raiz; this.capa = h('div.muestra-capa'); this.sitio = h('div.muestra-visor', { hidden: true }); this.espera = h('span.muestra-espera', { hidden: true }, 'Un momento…'); raiz.classList.add('muestra'); raiz.append(this.capa, this.sitio, this.espera); this.turno = 0; this.nada(); }
  cerrar() { this.turno++; this.cola = null; this.visor?.cerrar(); this.visor = null; }

  /** Un dibujo suelto en vez de la figura (o nada: Miniclaude saluda) */
  poner(...que) { this.turno++; this.cola = null; this.clave = null; this.sitio.hidden = true; this.espera.hidden = true; vaciar(this.capa, ...que); }
  nada() { this.poner(pieza('mini_saludar', { k: 1.5 })); }
  lugar(id) { this.poner(lugar(id, 2.5)); }
  cancion(estilo) { this.poner(caratula(estilo, 1.5)); }
  sonido() { this.poner(grande('efecto', 1.5)); }

  /** La figura (o varias) tal como va. `pixel`: en píxeles · `donde`: el lugar que se ve detrás · `respira`: es un ser vivo */
  figura(q, { pixel = false, donde = null, respira = true } = {}) {
    const clave = JSON.stringify([q, pixel, donde]); if (clave === this.clave) return; this.clave = clave; this.turno++; this.cola = { q, pixel, donde, respira, turno: this.turno }; if (!this.ocupada) this.sigue();
  }
  /** De una en una, y siempre la última: lo que se quedó por el camino ya no interesa */
  async sigue() {
    this.ocupada = true; while (this.cola) {
      const c = this.cola; this.cola = null; const lenta = setTimeout(() => { if (c.turno === this.turno) this.espera.hidden = false; }, 500);
      try {
        const { datos, vista } = await boceto({ figura: c.q, ...(c.pixel ? { px: 96 } : { modo: 'glb' }) }); if (c.turno !== this.turno) continue;
        if (c.pixel) await this.foto(new Blob([datos], { type: 'image/png' }), c.donde); else { this.visor ||= new VisorModelo(this.sitio, null, { titulo: 'Lo que estás creando', giro: false, mandos: false }); this.sitio.hidden = false; const fondo = c.donde ? lugar(c.donde, 2.5) : null; vaciar(this.capa); await this.visor.poner(datos, { vista: vista || [24, 10], respira: c.respira && !quieto(), fondo }); }
      } catch { if (c.turno === this.turno) { this.clave = null; this.nada(); } } finally { clearTimeout(lenta); if (c.turno === this.turno) this.espera.hidden = true; }
    } this.ocupada = false;
  }
  async foto(b, donde) { const i = new Image(), u = URL.createObjectURL(b); i.alt = ''; i.src = u; try { await i.decode(); } finally { URL.revokeObjectURL(u); } i.style.width = `calc(var(--u) * ${i.naturalWidth})`; this.sitio.hidden = true; vaciar(this.capa, donde && lugar(donde, 2.5), i); }
}
