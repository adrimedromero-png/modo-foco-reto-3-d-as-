/* Modo Foco · de dónde sale el tiempo de uso. Hoy: a mano, captura leída en el móvil o atajo.
   Cuando haya app nativa, solo cambia este archivo (origen: "auto").
   El lector es el mismo del analizador (/analizador.js): si se corrige allí, corregir también aquí. */
(function () {
  'use strict';
  var MF = window.MF = window.MF || {}, U = MF.uso = {}, worker = null;
  function script(src) { return new Promise(function (ok, ko) { if (window.Tesseract) return ok(); var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); }); }
  function prepara(f) {
    return new Promise(function (ok, ko) {
      var img = new Image(), url = URL.createObjectURL(f);
      img.onload = function () {
        var esc = Math.min(2.5, Math.max(1, 1400 / img.width)), c = document.createElement('canvas'); c.width = Math.round(img.width * esc); c.height = Math.round(img.height * esc);
        var x = c.getContext('2d'); x.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        var d = x.getImageData(0, 0, c.width, c.height), p = d.data, suma = 0;
        for (var i = 0; i < p.length; i += 4) { var g = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2]; p[i] = p[i + 1] = p[i + 2] = g; suma += g; }
        if (suma / (p.length / 4) < 120) for (var j = 0; j < p.length; j += 4) p[j] = p[j + 1] = p[j + 2] = 255 - p[j];
        x.putImageData(d, 0, 0); ok(c);
      };
      img.onerror = function () { URL.revokeObjectURL(url); ko(new Error('imagen')); }; img.src = url;
    });
  }
  /* lee la captura en este móvil y devuelve {min, apps:[{nombre,min}]} o null */
  U.leer = function (archivo, avisa) {
    var raiz = new URL('/ocr/', location.origin).href;
    return script(raiz + 'tesseract.min.js').then(function () {
      if (worker) return worker;
      return window.Tesseract.createWorker('spa', 1, { workerPath: raiz + 'worker.min.js', corePath: raiz + 'core', langPath: raiz + 'lang', gzip: true, logger: function (m) { U.avisa && U.avisa(m); } }).then(function (w) { return (worker = w); });
    }).then(function (w) { U.avisa = function (m) { if (avisa) avisa(m.status === 'recognizing text' ? m.progress : 0); }; return prepara(archivo).then(function (c) { return w.recognize(c); }); })
      .then(function (r) { return U.interpretar(r.data.text || ''); });
  };

  /* ── interpretar el texto: total diario y apps ── */
  var RE_DUR = /(\d{1,2})\s*h(?:oras?|rs?)?\.?\s*(?:y\s*)?(\d{1,2})\s*m(?:in(?:utos?)?)?\b|(\d{1,2})\s*h(?:oras?|rs?)?\b|(\d{1,3})\s*m(?:in(?:utos?)?)?\b/i;
  var CLAVE = /media|promedio|diari|hoy|tiempo de (?:uso|pantalla)|total|daily|average|today|screen time/i;
  var DESCARTA = /^(lun|mar|mi[eé]|jue|vie|s[aá]b|dom|semana|hoy|ayer|total|media|promedio|tiempo|categor|l[ií]mite|notificac|desbloqueo|recogid|actividad|ver todo|ajustes|bienestar|pantalla|social|productiv|entreten|creativ|juegos|lectura|informaci|otros|m[aá]s usad|limite|horario)/i;
  function minutosDe(m) {
    if (!m) return null;
    if (m[1]) return +m[1] * 60 + +m[2];
    if (m[3]) return +m[3] * 60;
    if (m[4]) return +m[4];
    return null;
  }
  var MEDIA = /media|promedio|average|daily average|al d[ií]a/i;
  var SEMANA = /semana|semanal|week|\(\d{1,2}\s*[-–]\s*\d{1,2}/i;
  var CATEG = /social|entreten|productiv|creativ|juegos|educaci|lectura|informaci|salud|utilidad|compras|viajes|otros|deporte|finanzas|entertainment|productivity|games|other/i;
  // une dígitos partidos por el OCR ("5 h 2 5 MIN" → "5 h 25 min")
  function limpia(l) {
    return l.replace(/[|_—–]/g, " ").replace(/\s+/g, " ").replace(/\b(\d) (\d)(?=\s*m)/gi, "$1$2").trim();
  }
  // total diario: 1) la cifra que sigue a "Media"; 2) línea clave; 3) total semanal / 7; 4) la mayor que no sea categoría
  function totalDe(lineas) {
    var semanal = lineas.some(function (l) { return SEMANA.test(l); });
    var durs = lineas.map(function (l) { var min = minutosDe(l.match(RE_DUR)); return min && min > 0 ? min : null; });
    var esCat = lineas.map(function (l) { return CATEG.test(l); });
    for (var i = 0; i < lineas.length; i++) {
      if (!MEDIA.test(lineas[i]) || esCat[i]) continue;
      for (var k = i; k <= i + 3 && k < lineas.length; k++) {
        if (k > i && (esCat[k] || /total/i.test(lineas[k]))) break;
        if (durs[k] && durs[k] <= 1440) return durs[k];
      }
    }
    for (var j = 0; j < lineas.length; j++) {
      if (!durs[j] || esCat[j] || (j > 0 && esCat[j - 1] && !CLAVE.test(lineas[j]))) continue;
      if (CLAVE.test(lineas[j]) || (j > 0 && CLAVE.test(lineas[j - 1]))) {
        if (durs[j] <= 1440 && !(semanal && /total/i.test(lineas[j] + (lineas[j - 1] || "")))) return durs[j];
        if (semanal) return Math.round(durs[j] / 7);
      }
    }
    var cand = durs.filter(function (d, x) { return d && d <= 1440 && !esCat[x] && !(x > 0 && esCat[x - 1]); });
    return cand.length ? Math.max.apply(null, cand) : null;
  }
  function interpretar(texto) {
    var lineas = texto.split(/\n+/).map(limpia).filter(Boolean);
    var total = totalDe(lineas), apps = [];
    lineas.forEach(function (l, i) {
      var m = l.match(RE_DUR), min = minutosDe(m);
      if (min !== null && min > 0 && min <= 24 * 60 && !CATEG.test(l)) {
        // fila de app: "Nombre  1 h 5 min" o nombre en la línea anterior
        var nombre = l.slice(0, m.index).replace(/[^\p{L}\p{N}&+'.\- ]/gu, "").trim();
        if (nombre.length < 3 && lineas[i - 1] && !RE_DUR.test(lineas[i - 1]) && !CATEG.test(lineas[i - 1])) nombre = lineas[i - 1].replace(/[^\p{L}\p{N}&+'.\- ]/gu, "").trim();
        if (nombre.length >= 3 && nombre.length <= 28 && !DESCARTA.test(nombre) && !CLAVE.test(nombre) && /\p{L}{2}/u.test(nombre)) apps.push({ nombre: nombre, min: min });
      }
    });
    apps = apps.filter(function (a) { return a.min < total || total === null; })
      .sort(function (a, b) { return b.min - a.min; })
      .filter(function (a, i, arr) { return arr.findIndex(function (x) { return x.nombre.toLowerCase() === a.nombre.toLowerCase(); }) === i; })
      .slice(0, 5);
    return total ? { min: total, apps: apps } : null;
  }

  U.interpretar = interpretar;
})();
