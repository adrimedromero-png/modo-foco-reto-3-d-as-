/* Acceso al reto de 30 días: el contenido lo entrega el servidor con un código válido y queda guardado para usarlo sin conexión. */
(function () {
  'use strict';
  var MF = window.MF = window.MF || {}, KEY = MF.KEY + '_reto30', memoria = null;
  function lee() { if (memoria) return memoria; try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }
  function pide(codigo) {
    return fetch('/api/acceso', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ codigo: codigo }), cache: 'no-store' }).then(function (r) {
      if (r.status === 403) return { r: 'no' };
      if (!r.ok) return { r: 'fallo' };
      return r.json().then(function (d) { return d && d.contenido && d.contenido.retos ? { r: 'ok', c: d.contenido, prueba: !!d.prueba, todo: !!d.todo } : { r: 'fallo' }; }).catch(function () { return { r: 'fallo' }; });
    }, function () { return { r: 'sinred' }; });
  }
  function guarda(c) { memoria = c; try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {} A.pon(); }
  var A = MF.acceso = {
    enlace: '',
    /* mete el contenido guardado en MF.data, con la misma forma de siempre */
    pon: function () {
      var c = lee() || {};
      MF.data.guia = c.guia || {}; MF.data.mecanismos = c.mecanismos || {}; MF.data.bonus_ia = c.bonus_ia || {};
      MF.data.retos = Object.assign({}, c.retos); MF.data.retos.list = MF.data.retos.retos || [];
      MF.data.retos.byDay = {}; MF.data.retos.list.forEach(function (r) { MF.data.retos.byDay[r.dia] = r; });
    },
    abierto: function () { return !!(MF.state.reto30.unlocked && MF.data && MF.data.retos && MF.data.retos.list.length); },
    /* devuelve 'ok', 'no' (código incorrecto), 'sinred' o 'fallo' */
    entra: function (codigo) {
      codigo = String(codigo || '').trim();
      return pide(codigo).then(function (x) { if (x.r === 'ok') { MF.state.reto30.acceso = codigo; A.prueba(x.prueba); MF.state.reto30.todo = x.todo; guarda(x.c); MF.setAccess(true); } return x.r; });
    },
    /* al abrir la app: trae los textos al día. Solo cierra si el servidor dice que el código ya no vale. */
    repasa: function () {
      var codigo = MF.state.reto30.acceso; if (!codigo || MF.demo) return Promise.resolve(false);
      var antes = JSON.stringify(lee());
      return pide(codigo).then(function (x) {
        if (MF.state.reto30.acceso !== codigo) return false;
        if (x.r === 'no') { memoria = null; try { localStorage.removeItem(KEY); } catch (e) {} MF.state.reto30.acceso = ''; MF.setAccess(false); A.pon(); return true; }
        if (x.r !== 'ok') return false;
        var estaba = A.abierto() && !!MF.state.reto30.todo === x.todo; A.prueba(x.prueba); MF.state.reto30.todo = x.todo; guarda(x.c); MF.setAccess(true);
        return !estaba || (antes !== JSON.stringify(x.c) && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || ''));
      });
    },
    /* con un código de prueba se puede empezar antes del lanzamiento */
    prueba: function (si) {
      var r = MF.state.reto30, f = window.FECHA_LANZAMIENTO; r.prueba = si;
      if (si && !r.started && r.guide && r.guide.startDate === f && MF.todayISO() < f) r.guide.startDate = MF.todayISO();
    },
    lanza: function () { return MF.state.reto30.prueba ? '2026-01-01' : window.FECHA_LANZAMIENTO; },
    olvida: function () { memoria = null; }
  };
})();
