/* MODO FOCO · Analizador Foco
   Lee la captura del tiempo de pantalla en el propio navegador (Tesseract.js, alojado en /ocr),
   calcula el informe y lleva al reto gratis de 3 días. Nada sale del dispositivo. */
(function () {
  "use strict";
  var ORDEN = ["inicio", "captura", "subir", "analizando", "confirmar", "informe", "reto"];
  var NOMBRES = { inicio: "analizador foco", captura: "haz la captura", subir: "sube la captura", analizando: "leyendo", confirmar: "revisa", informe: "tu informe", reto: "el reto de 3 días" };
  var pasos = {};
  document.querySelectorAll(".paso").forEach(function (p) { pasos[p.dataset.paso] = p; });
  var $ = function (id) { return document.getElementById(id); };
  var historial = [], actual = "inicio";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var estado = { manual: false, archivo: null, apps: [] };

  /* ── el plano de vídeo de cada paso ── */
  var PLANOS = { inicio: ["manos", ".05"], captura: ["manos", ".6"], subir: ["manos", ".6"], analizando: ["manos", ".75"], confirmar: ["manos", ".7"], informe: ["negro", "0"], reto: ["horizonte", ".66"] };
  function escena(id) { if (window.CINE) CINE.plano(PLANOS[id][0], PLANOS[id][1]); }

  /* ── navegación entre pasos ── */
  function ir(id, atras) {
    if (!pasos[id] || id === actual) return;
    if (!atras && actual !== "analizando") historial.push(actual);
    Object.keys(pasos).forEach(function (k) {
      var on = k === id;
      pasos[k].classList.toggle("activo", on);
      pasos[k].setAttribute("aria-hidden", String(!on));
      if ("inert" in pasos[k]) pasos[k].inert = !on;
    });
    actual = id;
    escena(id);
    pasos[id].scrollTop = 0;
    var i = ORDEN.indexOf(id);
    document.querySelector(".progreso i").style.width = (i / (ORDEN.length - 1) * 100) + "%";
    $("donde").textContent = (i === 0 ? "" : i + " de " + (ORDEN.length - 1) + ": ") + NOMBRES[id];
    $("atras").disabled = historial.length === 0 || id === "analizando";
    setTimeout(function () { pasos[id].focus({ preventScroll: true }); }, 50);
  }
  Object.keys(pasos).forEach(function (k) { pasos[k].tabIndex = -1; });
  $("atras").addEventListener("click", function () {
    var prev = historial.pop();
    if (prev === "analizando") prev = historial.pop();
    if (prev) ir(prev, true);
  });
  document.querySelectorAll("[data-ir]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (b.hasAttribute("data-manual")) prepararConfirmar(null, true);
      ir(b.dataset.ir);
    });
  });
  escena("inicio");
  // enlaces directos al formulario (emails, mensajes de FOCO)
  if (location.hash === "#apuntate" || location.hash === "#reto") { ir("reto"); historial = ["inicio"]; $("atras").disabled = false; }
  else {
    Object.keys(pasos).forEach(function (k) { pasos[k].setAttribute("aria-hidden", String(k !== "inicio")); if ("inert" in pasos[k]) pasos[k].inert = k !== "inicio"; });
    $("atras").disabled = true;
  }

  /* ── pestañas iPhone / Android ── */
  document.querySelectorAll("[data-so]").forEach(function (t) {
    t.addEventListener("click", function () {
      document.querySelectorAll("[data-so]").forEach(function (x) { x.setAttribute("aria-selected", String(x === t)); });
      document.querySelectorAll("[data-so-panel]").forEach(function (p) { p.hidden = p.dataset.soPanel !== t.dataset.so; });
    });
  });
  if (/android/i.test(navigator.userAgent)) { var a = document.querySelector('[data-so="android"]'); if (a) a.click(); }

  /* ── subir la captura ── */
  var zona = document.querySelector(".soltar"), input = $("archivo"), vista = $("vista");
  function cargar(f) {
    $("errorSubir").hidden = true;
    if (!f || !/^image\//.test(f.type)) { mostrarError("errorSubir", "Elige una imagen (una captura de pantalla)."); return; }
    estado.archivo = f;
    var url = URL.createObjectURL(f);
    vista.src = url; vista.hidden = false; $("imgAnalisis").src = url;
    zona.classList.add("lleno");
    zona.querySelector(".soltar-txt b").textContent = "captura lista";
    zona.querySelector(".soltar-txt .niebla").textContent = "toca para cambiarla";
    $("btnAnalizar").disabled = false;
  }
  input.addEventListener("change", function () { cargar(input.files[0]); });
  ["dragenter", "dragover"].forEach(function (ev) { zona.addEventListener(ev, function (e) { e.preventDefault(); zona.classList.add("encima"); }); });
  ["dragleave", "drop"].forEach(function (ev) { zona.addEventListener(ev, function (e) { e.preventDefault(); zona.classList.remove("encima"); }); });
  zona.addEventListener("drop", function (e) { if (e.dataTransfer.files[0]) cargar(e.dataTransfer.files[0]); });
  function mostrarError(id, txt) { var el = $(id); el.textContent = txt; el.hidden = false; }

  /* ── preparar la imagen: más grande, en grises y en positivo ── */
  function prepararImagen(f) {
    return new Promise(function (ok, ko) {
      var img = new Image();
      img.onload = function () {
        var esc = Math.min(2.5, Math.max(1, 1400 / img.width));
        var c = document.createElement("canvas");
        c.width = Math.round(img.width * esc); c.height = Math.round(img.height * esc);
        var x = c.getContext("2d");
        x.drawImage(img, 0, 0, c.width, c.height);
        var d = x.getImageData(0, 0, c.width, c.height), p = d.data, suma = 0;
        for (var i = 0; i < p.length; i += 4) { var g = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2]; p[i] = p[i + 1] = p[i + 2] = g; suma += g; }
        var oscuro = suma / (p.length / 4) < 120;
        if (oscuro) for (var j = 0; j < p.length; j += 4) { p[j] = p[j + 1] = p[j + 2] = 255 - p[j]; }
        x.putImageData(d, 0, 0);
        ok(c);
      };
      img.onerror = ko;
      img.src = URL.createObjectURL(f);
    });
  }

  /* ── leer el texto de la captura ── */
  var worker = null;
  function crearWorker(log) {
    if (worker) return Promise.resolve(worker);
    return window.Tesseract.createWorker("spa", 1, {
      workerPath: new URL("ocr/worker.min.js", document.baseURI).href, corePath: new URL("ocr/core", document.baseURI).href, langPath: new URL("ocr/lang", document.baseURI).href, gzip: true,
      logger: log
    }).then(function (w) { worker = w; return w; });
  }
  $("btnAnalizar").addEventListener("click", function () {
    if (!estado.archivo) return;
    ir("analizando");
    var barra = $("barraOcr"), est = $("estadoOcr"), foto = document.querySelector(".enfocando");
    var mensajes = { "loading tesseract core": "preparando el lector…", "initializing tesseract": "preparando el lector…", "loading language traineddata": "cargando el idioma…", "initializing api": "casi listo…", "recognizing text": "leyendo tus números…" };
    var progreso = function (m) {
      var base = m.status === "recognizing text" ? 40 + m.progress * 60 : Math.min(40, (m.progress || 0) * 40);
      barra.style.width = base + "%";
      foto.style.setProperty("--borroso", Math.max(0, 16 - base / 6) + "px");
      if (mensajes[m.status]) est.textContent = mensajes[m.status];
    };
    if (!window.Tesseract) { prepararConfirmar(null, false); ir("confirmar"); return; }
    Promise.all([crearWorker(progreso), prepararImagen(estado.archivo)])
      .then(function (r) { return r[0].recognize(r[1]); })
      .then(function (res) {
        barra.style.width = "100%"; foto.style.setProperty("--borroso", "0px");
        est.textContent = "listo.";
        var datos = interpretar(res.data.text || "");
        setTimeout(function () { prepararConfirmar(datos, false); ir("confirmar"); }, reduce ? 0 : 700);
      })
      .catch(function () { prepararConfirmar(null, false); ir("confirmar"); });
  });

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

  /* ── paso de revisar ── */
  function filaApp(nombre, min) {
    var f = document.createElement("div"); f.className = "app";
    f.innerHTML = '<input type="text" placeholder="nombre de la app" aria-label="Nombre de la app"><input type="number" min="0" max="1440" inputmode="numeric" placeholder="min" aria-label="Minutos al día"><button type="button" aria-label="Quitar">×</button>';
    f.children[0].value = nombre || ""; f.children[1].value = min || "";
    f.children[2].addEventListener("click", function () { f.remove(); });
    $("apps").appendChild(f);
  }
  $("addApp").addEventListener("click", function () { filaApp("", ""); });
  function prepararConfirmar(datos, manual) {
    estado.manual = manual;
    $("apps").innerHTML = "";
    $("avisoOcr").hidden = manual || !!datos;
    $("tituloConfirmar").textContent = manual ? "escribe tu tiempo de pantalla." : datos ? "esto es lo que hemos leído. ¿es correcto?" : "escríbelo tú.";
    if (datos) {
      $("horas").value = Math.floor(datos.min / 60); $("minutos").value = datos.min % 60;
      datos.apps.forEach(function (a) { filaApp(a.nombre, a.min); });
    } else { $("horas").value = ""; $("minutos").value = ""; }
    if (!$("apps").children.length) filaApp("", "");
  }

  /* ── informe ── */
  var fmt = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 1 });
  var redondo = function (n) { return fmt.format(n >= 10 ? Math.round(n) : Math.round(n * 10) / 10); };
  var hm = function (min) { var h = Math.floor(min / 60), m = Math.round(min % 60); return (h ? h + " h " : "") + (m || !h ? m + " min" : ""); };
  var informe = null;
  $("btnInforme").addEventListener("click", function () {
    $("errorConfirmar").hidden = true;
    var h = parseInt($("horas").value || "0", 10), m = parseInt($("minutos").value || "0", 10);
    var min = h * 60 + m;
    if (!(min > 0) || min > 24 * 60) { mostrarError("errorConfirmar", "Pon tu tiempo de pantalla al día (por ejemplo, 3 h 40 min)."); return; }
    var apps = Array.prototype.map.call($("apps").children, function (f) { return { nombre: f.children[0].value.trim(), min: parseInt(f.children[1].value || "0", 10) }; })
      .filter(function (a) { return a.nombre && a.min > 0; }).sort(function (a, b) { return b.min - a.min; });
    var edad = parseInt($("edad").value || "0", 10);
    informe = { min: min, apps: apps, edad: edad >= 10 && edad < 80 ? edad : null, codigo: "MF-" + Math.random().toString(36).slice(2,7).toUpperCase() };
    pintarInforme();
    ir("informe");
    revelar();
  });
  function pintarInforme() {
    var h = informe.min / 60;
    var dias = h * 365 / 24, horasAno = h * 365, despierto = h / 16 * 100, decada = h * 10 / 24;
    $("informeTitular").textContent = hm(informe.min) + (informe.min < 300 ? " al día parece poco." : " al día.") + " son";
    var n = Math.max(1, Math.round(dias));
    $("fraseFecha").innerHTML = n >= 365 ? "Es el año entero, día y noche, sin soltar la pantalla." :
      "Es como no soltar la pantalla desde el 1 de enero hasta el <b>" + CINE.fecha(n) + "</b>, día y noche.";
    var html = '<div class="dato"><div class="num">' + Math.round(despierto) + ' %</div><div class="txt">de tu tiempo despierto (sobre 16 h al día)</div></div>' +
      '<div class="dato"><div class="num">' + redondo(h * 7) + '</div><div class="txt">horas a la semana</div></div>' +
      '<div class="dato"><div class="num">' + fmt.format(Math.round(horasAno)) + '</div><div class="txt">horas al año</div></div>';
    if (informe.edad && informe.edad < 70) {
      var anos = (70 - informe.edad) * h / 24;
      html += '<div class="dato"><div class="num">' + redondo(anos) + '</div><div class="txt">años de pantalla de aquí a los 70, si sigues igual</div></div>';
    } else {
      html += '<div class="dato"><div class="num">' + redondo(decada) + '</div><div class="txt">años de pantalla en los próximos 10 años</div></div>';
    }
    informe.apps.slice(0, 3).forEach(function (a) {
      html += '<div class="dato"><div class="num">' + redondo(a.min * 365 / 60 / 24) + '</div><div class="txt">días al año en <b class="hueso">' + escapar(a.nombre) + '</b></div></div>';
    });
    // equivalencias: cuentas sencillas con supuestos a la vista
    var eq = [
      [Math.floor(horasAno / 6), "libros", "de unas 6 h de lectura"],
      [Math.floor(horasAno / 1), "entrenos", "de 1 hora"],
      [Math.floor(horasAno / 1.5), "cenas sin prisa", "de hora y media"],
      [Math.floor(horasAno / 2), "películas", "de 2 horas"]
    ];
    html += '<div class="dato equivalencias"><span class="etiqueta">con esas horas al año cabrían</span><ul>' +
      eq.map(function (e) { return '<li><b>' + fmt.format(e[0]) + '</b> ' + e[1] + ' <span class="niebla">' + e[2] + '</span></li>'; }).join("") + '</ul></div>';
    $("informe").innerHTML = html;
    var f = document.querySelector('form[name="lista-espera"] input[name="horas"]'); if (f) f.value = hm(informe.min);
    try { localStorage.setItem("mf_informe", JSON.stringify({ fecha: new Date().toISOString().slice(0, 10), min: informe.min, apps: informe.apps.slice(0, 3) })); } catch (e) {}
    antesDespues();
    simular(true);
    prepararImagenHistoria();
  }
  /* el momento fuerte: el número sube mientras el año se apaga día a día */
  var ano = CINE.ano($("ano"));
  function revelar() {
    var dias = informe.min / 60 * 365 / 24, n = $("numDias");
    ano.apaga(0, 0);
    n.textContent = "0";
    setTimeout(function () {
      ano.apaga(dias, Math.min(4200, 1600 + dias * 22), function (p) { n.textContent = p === 1 ? redondo(dias) : Math.round(dias * p); });
    }, reduce ? 0 : 900);
  }
  function escapar(s) { return s.replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function simular(sinPintar) {
    var pct = +$("pct").value; $("pctOut").textContent = pct;
    var minRec = informe.min * pct / 100;
    $("simRes").textContent = "recuperas " + redondo(minRec * 365 / 60 / 24) + " días al año. " + hm(minRec) + " cada día, para ti.";
    if (!sinPintar) { $("numDias").textContent = redondo(informe.min / 60 * 365 / 24); ano.devuelve(minRec * 365 / 60 / 24); }
  }
  $("pct").addEventListener("input", function () { if (informe) simular(); });

  /* ── antes y después (se guarda solo en este navegador) ── */
  function antesDespues() {
    var hoy = new Date().toISOString().slice(0, 10), caja = $("antesDespues"), previo = null;
    try { previo = JSON.parse(localStorage.getItem("mf_primera") || "null"); } catch (e) { previo = null; }
    if (previo && previo.fecha !== hoy && previo.min) {
      var dif = previo.min - informe.min;
      caja.innerHTML = 'antes (' + previo.fecha.split("-").reverse().join("/") + '): <b>' + hm(previo.min) + '</b> · ahora: <b>' + hm(informe.min) + '</b> · ' +
        (dif > 0 ? 'has recuperado <b>' + hm(dif) + '</b> al día.' : dif < 0 ? 'hoy ha sido un día más largo. Mañana es otro intento.' : 'igual que antes. Sigue con el paso de hoy.');
      caja.hidden = false;
    } else {
      caja.hidden = true;
      try { if (!previo) localStorage.setItem("mf_primera", JSON.stringify({ fecha: hoy, min: informe.min })); } catch (e) {}
    }
  }

  /* ── imagen vertical para historias (1080 × 1920) ── */
  var archivo = null, turno = 0;
  function prepararImagenHistoria() {
    var c = $("lienzo"), x = c.getContext("2d"), W = c.width, H = c.height, yo = ++turno;
    archivo = null;
    var dias = informe.min / 60 * 365 / 24, n = Math.min(365, Math.round(dias)), codigo = redondo(dias);
    var foto = new Image();
    var letras = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('900 60px "Inter Display"'), document.fonts.load('600 30px "Inter"'), document.fonts.load('400 30px "Inter"')]) : Promise.resolve();
    var carga = new Promise(function (ok) { foto.onload = function () { ok(true); }; foto.onerror = function () { ok(false); }; });
    foto.src = "video/horizonte-v.jpg";
    Promise.all([carga, letras.catch(function () {})]).then(function (r) {
      if (yo !== turno) return;
      x.fillStyle = "#0D0C0B"; x.fillRect(0, 0, W, H);
      if (r[0]) {   // el amanecer asoma abajo
        x.globalAlpha = 0.75; x.drawImage(foto, 0, 900, 1080, 1920); x.globalAlpha = 1;
        var g = x.createLinearGradient(0, 900, 0, H);
        g.addColorStop(0, "#0D0C0B"); g.addColorStop(0.42, "rgba(13,12,11,.55)"); g.addColorStop(1, "rgba(13,12,11,.3)");
        x.fillStyle = g; x.fillRect(0, 890, W, H - 890);
      }
      var negra = function (t, px, X, Y, color) { x.font = "900 " + px + 'px "Inter Display", Inter, sans-serif'; if ("letterSpacing" in x) x.letterSpacing = (-px * 0.045) + "px"; if ("wordSpacing" in x) x.wordSpacing = (px * 0.07) + "px"; x.fillStyle = color || "#F3F1EC"; x.fillText(t, X, Y); return x.measureText(t).width; };
      x.textBaseline = "alphabetic";
      negra("cada año, el móvil", 76, 90, 330);
      negra("se lleva", 76, 90, 414);
      var ancho = negra(codigo, 380, 72, 760);
      negra("días de", 72, 90 + ancho + 20, 676);
      negra("mi vida.", 72, 90 + ancho + 20, 756);
      // el año
      var L = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], paso = 900 / 31, lado = paso - 7, k = 0;
      L.forEach(function (total, m) {
        for (var i = 0; i < total; i++, k++) {
          x.fillStyle = k < n ? "rgba(243,241,236,.13)" : "#F3F1EC";
          redondeado(x, 90 + i * paso, 850 + m * paso, lado, lado, 6); x.fill();
        }
      });
      if ("letterSpacing" in x) x.letterSpacing = "0px";
      if ("wordSpacing" in x) x.wordSpacing = "0px";
      x.fillStyle = "#F3F1EC"; x.font = '400 38px "Inter", sans-serif';
      if (n < 365) { x.fillText("como no soltarlo del 1 de enero", 90, 1290); x.fillText("al " + CINE.fecha(Math.max(1, n)) + ", día y noche.", 90, 1342); }
      // la pregunta, con la caja de los reels
      var w = negra("¿y a ti?", 104, 118, 1520, "transparent");
      x.fillStyle = "#F3F1EC"; redondeado(x, 90, 1424, w + 56, 132, 26); x.fill();
      negra("¿y a ti?", 104, 118, 1522, "#141312");
      if ("letterSpacing" in x) x.letterSpacing = "0px";
      if ("wordSpacing" in x) x.wordSpacing = "0px";
      x.fillStyle = "#F3F1EC"; x.font = '600 38px "Inter", sans-serif'; x.fillText("modofoco-reto.vercel.app", 90, 1632);
      c.toBlob(function (b) { if (b && yo === turno) archivo = new File([b], "mi-numero-modo-foco.png", { type: "image/png" }); }, "image/png");
    });
  }
  function avisar(txt) {
    var t = document.querySelector(".toast"); if (!t) return;
    t.textContent = txt; t.classList.add("ver"); setTimeout(function () { t.classList.remove("ver"); }, 2600);
  }
  function descargar() {
    var a = document.createElement("a"), url = URL.createObjectURL(archivo);
    a.href = url; a.download = archivo.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    avisar("imagen guardada, lista para tus historias");
  }
  $("btnGuardar").addEventListener("click", function () {
    if (!informe) return;
    if (!archivo) { avisar("un segundo, la estamos preparando"); return; }
    var tactil = window.matchMedia("(pointer: coarse)").matches;
    if (tactil && navigator.canShare && navigator.canShare({ files: [archivo] })) {
      navigator.share({ files: [archivo] }).catch(function (e) { if (e && e.name !== "AbortError") descargar(); });
    } else descargar();
  });
  function redondeado(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
})();

/* Si viene del día 1 del reto (/?volver=dia-1), al terminar el informe le devolvemos allí. */
(function () {
  if (!/[?&]volver=dia-1\b/.test(location.search)) return;
  document.querySelectorAll('[data-paso="informe"] [data-ir="reto"]').forEach(function (b) {
    var a = document.createElement("a");
    a.className = b.className; a.href = "/dia-1#numero"; a.textContent = "seguir con el día 1 →";
    b.parentNode.replaceChild(a, b);
  });
})();
