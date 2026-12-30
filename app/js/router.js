(function () {
  'use strict';
  var MF = window.MF = window.MF || {}, routes = {}, R = MF.router = { current: '' };
  MF.view = function (path, fn) { routes[path] = fn; };
  R.ruta = function (path, fn) { routes[path] = function (resto) { return fn(resto); }; };
  // '#/semana/dia/2026-12-30' → la ruta más larga que exista, y el resto como datos
  function busca(path) { var t = path.split('/'), resto = []; while (t.length > 1) { var k = t.join('/'); if (routes[k]) return { fn: routes[k], resto: resto }; resto.unshift(decodeURIComponent(t.pop())); } return { fn: routes['#/hoy'], resto: [] }; }
  R.parse = function () { try { return (location.hash || '#/hoy').split('?')[0]; } catch (e) { return '#/hoy'; } };
  R.go = function (path) { try { var target = path.charAt(0) === '#' ? path : '#/' + path; if (location.hash === target) R.render(); else location.hash = target; } catch (e) {} };
  R.refresca = function () { var y = window.scrollY, f = document.activeElement, k = f && f.dataset && f.dataset.d ? '[data-d="' + f.dataset.d + '"]' + (f.dataset.v ? '[data-v="' + CSS.escape(f.dataset.v) + '"]' : '') + (f.dataset.k ? '[data-k="' + f.dataset.k + '"]' : '') + (f.dataset.i ? '[data-i="' + f.dataset.i + '"]' : '') : ''; R.render(true); window.scrollTo(0, y); if (k) { var g = document.querySelector('#view ' + k); if (g) g.focus({ preventScroll: true }); } };
  R.render = function (quieto) {
    quieto = quieto === true;
    try {
      var path = R.parse(), hit = busca(path), otra = MF.C && MF.state && MF.data ? MF.C.pantalla(path) : null, fn = otra || hit.fn;
      R.current = path;
      var el = document.getElementById('view');
      if (!el || !fn) return;
      el.classList.toggle('quieto', quieto);
      el.innerHTML = fn(hit.resto);
      if (MF.ui) { MF.ui.updateNav(path); MF.ui.bind(); }
      if (!quieto) { window.scrollTo(0, 0); if (R.listo) el.focus({ preventScroll: true }); R.listo = true; }
    } catch (e) {
      if (window.console) console.error(e);
      var el = document.getElementById('view');
      if (el) el.innerHTML = '<section class="panel"><h1>no se ha podido abrir esta pantalla</h1><p>Tus datos siguen guardados. Cierra la app y vuelve a abrirla.</p></section>';
    }
  };
  R.start = function () { window.addEventListener('hashchange', R.render); R.render(); };
})();
