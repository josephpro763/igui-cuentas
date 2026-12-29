// La puerta de Igui: los vídeos a la izquierda (de uno en uno) y entrar/crear cuenta a la derecha.
// Al entrar, se abre el taller.
const $ = (id) => document.getElementById(id);
const PELIS = [
  { src: 'video/igui-en-internet.mp4', titulo: 'Igui se va a internet' },
  { src: 'video/el-gran-desfile.mp4', titulo: 'El gran desfile de Igui' },
];
let i = 0;

function pon(n) {
  i = (n + PELIS.length) % PELIS.length;
  const p = PELIS[i], v = $('peli');
  v.src = p.src; v.load();
  $('peli-titulo').textContent = p.titulo;
  $('peli-cuenta').textContent = `${i + 1} / ${PELIS.length}`;
}

function dentro(usuario) {
  $('yo').textContent = usuario;
  $('formulario').hidden = true; $('bienvenida').hidden = false;
}
function fuera() {
  $('bienvenida').hidden = true; $('formulario').hidden = false;
  $('contra').value = ''; $('mal').textContent = '';
}
function aviso(m) { $('mal').textContent = m || ''; }

async function api(ruta, cuerpo) {
  const r = await fetch(ruta, {
    method: cuerpo ? 'POST' : 'GET',
    headers: cuerpo ? { 'Content-Type': 'application/json' } : {},
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'No se ha podido. Inténtalo otra vez.');
  return d;
}

async function entrar(ruta) {
  aviso('');
  const nombre = $('nombre').value.trim(), contra = $('contra').value;
  if (!nombre || !contra) return aviso('Pon un nombre y una contraseña.');
  try { const d = await api(ruta, { nombre, contra }); dentro(d.usuario); }
  catch (e) { aviso(e.message); }
}

$('form').addEventListener('submit', (e) => { e.preventDefault(); entrar('/api/cuenta/entrar'); });
$('btn-registro').addEventListener('click', () => entrar('/api/cuenta/registro'));
$('salir').addEventListener('click', async () => { try { await api('/api/cuenta/salir', {}); } catch {} fuera(); });
$('siguiente').addEventListener('click', () => pon(i + 1));
$('anterior').addEventListener('click', () => pon(i - 1));

pon(0); // los vídeos están desde el principio, a la izquierda
(async () => {
  try { const { usuario } = await api('/api/cuenta/yo'); usuario ? dentro(usuario) : fuera(); }
  catch { fuera(); }
})();
