// Antes de pintar nada: cuánto mide un píxel de arte en esta pantalla y si el taller está de día o de noche.
(function () {
  var raiz = document.documentElement;
  function medir() {
    var d = window.devicePixelRatio || 1, n = Math.max(1, Math.round(2 * d)); // píxeles de pantalla por píxel de arte: siempre un número entero
    raiz.style.setProperty('--u', n / d + 'px'); raiz.style.setProperty('--m', Math.max(1, Math.round(1.34 * d)) / d + 'px'); window.iguiPixel = { pantalla: n, css: n / d, d: d };
  }
  medir(); window.addEventListener('resize', medir);
  var tema = null; try { tema = localStorage.getItem('igui.tema'); } catch (e) { /* sin memoria */ }
  if (tema !== 'dia' && tema !== 'noche') { var h = new Date().getHours(); tema = h >= 20 || h < 7 ? 'noche' : 'dia'; }
  raiz.dataset.tema = tema;
})();
