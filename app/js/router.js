(function () {
  'use strict';
  var MF = window.MF = window.MF || {}, routes = {}, R = MF.router = { current: '' };
  MF.view = function (path, fn) { routes[path] = fn; };
  R.parse = function () { try { return (location.hash || '#/hoy').split('?')[0]; } catch (e) { return '#/hoy'; } };
  R.go = function (path) { try { var target = path.charAt(0) === '#' ? path : '#/' + path; if (location.hash === target) R.render(); else location.hash = target; } catch (e) {} };
  R.render = function () {
    try {
      var path = R.parse(), fn = routes[path] || routes['#/hoy'];
      R.current = path;
      var el = document.getElementById('view');
      if (!el || !fn) return;
      el.innerHTML = fn();
      if (MF.ui) { MF.ui.updateNav(path); MF.ui.bind(); }
      if (window.scrollTo) window.scrollTo(0, 0);
    } catch (e) {
      var el = document.getElementById('view');
      if (el) el.innerHTML = '<section class="panel"><h1>no se ha podido abrir esta pantalla</h1><p>Vuelve a intentarlo.</p></section>';
    }
  };
  R.start = function () { window.addEventListener('hashchange', R.render); R.render(); };
})();
