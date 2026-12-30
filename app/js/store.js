/* Estado local de los dos retos. Solo persiste en modofoco_v1; las capturas van a IndexedDB. */
(function () {
  'use strict';
  var MF = window.MF = window.MF || {};
  var KEY = 'modofoco_v1', DB = 'modofoco_capturas_v1', STORE = 'capturas';
  function empty() {
    return { version: 1, welcomeSeen: false, porque: '', reto3: { started: false, startDate: '', baselineHours: null, registros: {}, carta: { texto: '', sellada: false } }, reto30: { unlocked: false, started: false, startDate: '', day: 0, registros: {}, currentStreak: 0, bestStreak: 0, baselineHours: null, carta: { texto: '', sellada: false }, guide: { steps: {}, complete: false, current: 0, hours: 2, mechanismAnswers: {}, testAnswers: [], testResult: null, testResults: { inicio: null, dia29: null }, completedAt: '', startDate: '' }, captures: {}, cierre: { medicionFinal: null, loNotas: '', testimonio: { permiso: false, eleccion: '' } }, sistema: { normas: ['', '', ''], ajustes: {}, registroSemanal: false } }, diario: { v: 1, listo: false, migrado: false, objetivos: [], habitos: [], apps: [], nombres: {}, base: null, horaNoche: '21:00', dias: {}, compromiso: null, reto7: null, retos7: [], evaluaciones: [], sos: [], gente: [], notas: [], ayerVisto: '' }, debug: { date: '' } };
  }
  MF.vacio = empty;
  function merge(a, b) {
    if (!b || typeof b !== 'object') return a;
    Object.keys(b).forEach(function (k) {
      var v = b[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) merge(a[k], v);
      else a[k] = v;
    });
    return a;
  }
  function migrate(data) {
    if (!data || typeof data !== 'object') return empty();
    var result = empty();
    if (data.version === 1 && (data.reto3 || data.reto30)) {
      merge(result, data);
      var r30 = result.reto30; r30.registros = r30.registros || {};
      Object.keys(r30.registros).forEach(function (day) { var rec = r30.registros[day] || {}; if (!Array.isArray(rec.momentos)) rec.momentos = []; r30.registros[day] = rec; });
      r30.cierre = r30.cierre || { medicionFinal: null, loNotas: '', testimonio: { permiso: false, eleccion: '' } }; r30.cierre.testimonio = r30.cierre.testimonio || { permiso: false, eleccion: '' }; r30.sistema = r30.sistema || { normas: ['', '', ''], ajustes: {}, registroSemanal: false }; r30.sistema.normas = Array.isArray(r30.sistema.normas) ? r30.sistema.normas : ['', '', '']; r30.sistema.ajustes = r30.sistema.ajustes || {}; r30.currentStreak = Number(r30.currentStreak) || 0; r30.bestStreak = Math.max(Number(r30.bestStreak) || 0, r30.currentStreak);
      var run = 0, historic = 0; Object.keys(r30.registros).map(Number).sort(function (a,b) { return a-b; }).forEach(function (day) { var rec = r30.registros[String(day)]; if (rec.tarea === 'si' || rec.tarea === 'a_medias') { run++; historic = Math.max(historic, run); } else run = 0; }); r30.bestStreak = Math.max(r30.bestStreak, historic);
      return result;
    }
    /* Migra datos de la primera maqueta de reto30 al esquema de la app grande. */
    if (data.guia || data.reto || data.acceso) {
      result.reto30.unlocked = !!(data.acceso && data.acceso.autorizado);
      result.reto30.started = !!(data.reto && data.reto.inicio);
      result.reto30.startDate = data.reto && data.reto.inicio || '';
      result.reto30.registros = data.reto && data.reto.registros || {};
      Object.keys(result.reto30.registros).forEach(function (day) { if (!Array.isArray(result.reto30.registros[day].momentos)) result.reto30.registros[day].momentos = []; });
      result.reto30.guide.complete = !!(data.guia && data.guia.completadaEn);
      result.welcomeSeen = result.reto30.started;
      return result;
    }
    return result;
  }
  function read() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var datos; try { datos = JSON.parse(raw); } catch (e) { try { localStorage.setItem(KEY + '_dañado', raw); } catch (x) {} return empty(); }
        // copia de seguridad única antes de estrenar el día a día
        if (!datos.diario) { try { if (!localStorage.getItem(KEY + '_copia')) localStorage.setItem(KEY + '_copia', raw); } catch (x) {} }
        try { return migrate(datos); } catch (e) { return empty(); }
      }
      var legacy = localStorage.getItem('modofoco30.v1') || localStorage.getItem('modofoco.v2');
      if (legacy) {
        var converted = migrate(JSON.parse(legacy));
        try { localStorage.setItem(KEY, JSON.stringify(converted)); } catch (e) {}
        return converted;
      }
    } catch (e) { /* almacenamiento no disponible o datos dañados */ }
    return empty();
  }
  MF.KEY = KEY;
  MF.state = read();
  try { if (typeof MF.state.porque !== 'string') MF.state.porque = ''; if (!MF.state.reto3) MF.state.reto3 = {}; if (!MF.state.reto3.carta) MF.state.reto3.carta = { texto: '', sellada: false }; if (!MF.state.reto30) MF.state.reto30 = {}; if (!MF.state.reto30.carta) MF.state.reto30.carta = { texto: '', sellada: false }; if (!MF.state.reto30.guide) MF.state.reto30.guide = { steps: {}, complete: false }; try { MF.state.reto30.guide = Object.assign({ steps: {}, complete: false, current: 0, hours: 2, mechanismAnswers: {}, testAnswers: [], testResult: null, testResults: { inicio: null, dia29: null }, completedAt: '', startDate: '' }, MF.state.reto30.guide); } catch (e) {} } catch (e) {}
  MF.topMomentos = function () { try { var counts = {}; [MF.state.reto3, MF.state.reto30].forEach(function (challenge) { Object.keys(challenge && challenge.registros || {}).forEach(function (day) { var moments = challenge.registros[day] && challenge.registros[day].momentos; (Array.isArray(moments) ? moments : []).forEach(function (id) { if (typeof id === 'string') counts[id] = (counts[id] || 0) + 1; }); }); }); var labels = (MF.data && MF.data.momentos && MF.data.momentos.chips || []); return Object.keys(counts).map(function (id) { var chip = labels.find(function (item) { return item.id === id; }); return { id: id, label: MF.limpia ? MF.limpia(chip ? chip.label : id) : (chip ? chip.label : id), count: counts[id] }; }).sort(function (a,b) { return b.count-a.count || a.id.localeCompare(b.id); }).slice(0,3); } catch (e) { return []; } };
  MF.demo = false;
  MF.save = function () {
    if (MF.demo) return true;
    try { localStorage.setItem(KEY, JSON.stringify(MF.state)); return true; } catch (e) { return false; }
  };
  MF.reset = function () {
    try { var fresh = empty(); localStorage.removeItem(KEY); localStorage.removeItem(KEY + '_copia'); localStorage.removeItem(KEY + '_dañado'); localStorage.removeItem(KEY + '_reto30'); MF.state = fresh; MF.acceso.olvida(); MF.acceso.pon(); return MF.clearCaptures().then(function () { return true; }, function () { return false; }); }
    catch (e) { return Promise.resolve(false); }
  };
  MF.todayISO = function (date) {
    try {
      var chosen = date || (MF.state.debug && MF.state.debug.date);
      var d = chosen instanceof Date ? chosen : (chosen ? new Date(chosen + 'T12:00:00') : new Date());
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    } catch (e) { return ''; }
  };
  MF.setDebugDate = function (iso) {
    try { MF.state.debug.date = /^\d{4}-\d\d-\d\d$/.test(iso || '') ? iso : ''; MF.save(); return true; } catch (e) { return false; }
  };
  MF.dayNumber = function (start, today) {
    try {
      if (!/^\d{4}-\d\d-\d\d$/.test(start || '')) return 0;
      var a = new Date(start + 'T12:00:00'), b = new Date((today || MF.todayISO()) + 'T12:00:00');
      var elapsed = Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000);
      return Math.max(0, elapsed + 1);
    } catch (e) { return 0; }
  };
  MF.startChallenge = function (which) {
    try {
      var r = which === 'reto30' ? MF.state.reto30 : MF.state.reto3;
      r.started = true; r.startDate = MF.todayISO(); MF.state.welcomeSeen = true; MF.save();
    } catch (e) {}
  };
  MF.setAccess = function (ok) { try { MF.state.reto30.unlocked = !!ok; MF.save(); } catch (e) {} };
  MF.exportData = function () { try { var result = JSON.stringify({ app: 'Modo Foco', version: 1, data: MF.state }, null, 2); return result || ''; } catch (e) { return ''; } };
  MF.importData = function (json) { try { var obj = JSON.parse(json); var data = obj && obj.data; if (!obj || obj.app !== 'Modo Foco' || !data || data.version !== 1 || !data.reto3 || typeof data.reto3 !== 'object' || !data.reto30 || typeof data.reto30 !== 'object') return false; var next = migrate(data); if (!next || !next.reto3 || !next.reto30) return false; var previous = MF.state; if (!next.reto30.acceso && previous.reto30.acceso) { next.reto30.acceso = previous.reto30.acceso; next.reto30.unlocked = true; } MF.state = next; if (!MF.save()) { MF.state = previous; return false; } return true; } catch (e) { return false; } };
  MF.saveCapture = function (key, blob) {
    return new Promise(function (resolve) {
      try {
        if (!window.indexedDB) return resolve(false);
        var request = indexedDB.open(DB, 1);
        request.onupgradeneeded = function () { try { request.result.createObjectStore(STORE); } catch (e) {} };
        request.onerror = function () { resolve(false); };
        request.onsuccess = function () { try { var tx = request.result.transaction(STORE, 'readwrite'); tx.objectStore(STORE).put(blob, key); tx.oncomplete = function () { resolve(true); }; tx.onerror = function () { resolve(false); }; } catch (e) { resolve(false); } };
      } catch (e) { resolve(false); }
    });
  };
  MF.getCapture = function (key) {
    return new Promise(function (resolve) {
      try {
        if (!window.indexedDB) return resolve(null);
        var request = indexedDB.open(DB, 1);
        request.onupgradeneeded = function () { try { request.result.createObjectStore(STORE); } catch (e) {} };
        request.onerror = function () { resolve(null); };
        request.onsuccess = function () { try { var get = request.result.transaction(STORE, 'readonly').objectStore(STORE).get(key); get.onsuccess = function () { resolve(get.result || null); }; get.onerror = function () { resolve(null); }; } catch (e) { resolve(null); } };
      } catch (e) { resolve(null); }
    });
  };
  MF.clearCaptures = function () {
    return new Promise(function (resolve) {
      try {
        if (!window.indexedDB) return resolve(false);
        var request = indexedDB.open(DB, 1);
        request.onupgradeneeded = function () { try { request.result.createObjectStore(STORE); } catch (e) {} };
        request.onerror = function () { resolve(false); };
        request.onsuccess = function () { try { var tx = request.result.transaction(STORE, 'readwrite'); tx.objectStore(STORE).clear(); tx.oncomplete = function () { resolve(true); }; tx.onerror = function () { resolve(false); }; } catch (e) { resolve(false); } };
      } catch (e) { resolve(false); }
    });
  };
  try {
    var params = new URLSearchParams(location.search);
    if (params.has('demo')) {
      MF.demo = true;
      MF.state = empty();
      MF.state.welcomeSeen = true;
      MF.state.reto3.started = true; MF.state.reto3.startDate = MF.todayISO();
      MF.state.reto3.registros = { '1': { tarea: 'sí' }, '2': { tarea: 'a medias' } };
      MF.state.reto30.unlocked = true; MF.state.reto30.started = true;
      var targetDay = params.get('demo') === '30' ? 31 : 12;
      var start = new Date(); start.setDate(start.getDate() - targetDay + 1);
      MF.state.reto30.startDate = MF.todayISO(start);
      MF.state.reto30.day = targetDay;
    }
  } catch (e) {}
})();
