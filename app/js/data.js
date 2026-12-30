(function () {
  'use strict';
  var MF = window.MF = window.MF || {};
  var names = ['textos', 'descubre', 'reto3', 'retos', 'test', 'alternativas', 'mecanismos', 'guia', 'bonus_ia', 'faq', 'emails', 'momentos', 'diario', 'sos'];
  MF.data = null;
  MF.loadData = function () {
    if (MF.data) return Promise.resolve(MF.data);
    var jobs = names.map(function (name) {
      try {
        if (location.protocol === 'file:') return Promise.resolve((window.MF_FALLBACK || {})[name] || {});
        return fetch('contenido/' + name + '.json').then(function (res) { if (!res.ok) throw new Error('contenido'); return res.json(); }).catch(function () { return (window.MF_FALLBACK || {})[name] || {}; });
      } catch (e) { return Promise.resolve((window.MF_FALLBACK || {})[name] || {}); }
    });
    return Promise.all(jobs).then(function (values) {
      MF.data = {}; names.forEach(function (name, i) { MF.data[name] = values[i]; });
      MF.data.retos.list = MF.data.retos.retos || [];
      MF.data.retos.byDay = {}; MF.data.retos.list.forEach(function (r) { MF.data.retos.byDay[r.dia] = r; });
      return MF.data;
    }).catch(function () { MF.data = window.MF_FALLBACK || {}; return MF.data; });
  };
  MF.t = function (path, fallback) {
    try { var value = MF.data; path.split('.').forEach(function (key) { value = value && value[key]; }); return value == null ? (fallback || '') : value; } catch (e) { return fallback || ''; }
  };
})();
