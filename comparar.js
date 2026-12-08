/* MODO FOCO · Comparar (día 3): lee la captura de hoy en el navegador y la compara con la del día 1. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var fmt = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 1 });
  var redondo = function (n) { return fmt.format(n >= 10 ? Math.round(n) : Math.round(n * 10) / 10); };
  var hm = function (min) { min = Math.abs(min); var h = Math.floor(min / 60), m = Math.round(min % 60); return (h ? h + " h " : "") + (m || !h ? m + " min" : ""); };
  var leer = function (k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };

  // día 1 guardado por el analizador
  var antes = leer("mf_primera") || leer("mf_informe");
  if (antes && antes.min) {
    $("antesH").value = Math.floor(antes.min / 60); $("antesM").value = antes.min % 60;
    $("antesTxt").textContent = "Lo que guardaste el " + antes.fecha.split("-").reverse().join("/") + " (puedes corregirlo):";
  }

  // lectura de la captura (mismo lector que el analizador)
  var RE_DUR = /(\d{1,2})\s*h(?:oras?|rs?)?\.?\s*(?:y\s*)?(\d{1,2})\s*m(?:in(?:utos?)?)?\b|(\d{1,2})\s*h(?:oras?|rs?)?\b|(\d{1,3})\s*m(?:in(?:utos?)?)?\b/i;
  var CLAVE = /media|promedio|diari|hoy|tiempo de (?:uso|pantalla)|total|daily|average|today|screen time/i;
  function minutosDe(m) { if (!m) return null; if (m[1]) return +m[1] * 60 + +m[2]; if (m[3]) return +m[3] * 60; if (m[4]) return +m[4]; return null; }
  function total(texto) {
    var lineas = texto.split(/\n+/).map(function (l) { return l.replace(/\s+/g, " ").trim(); }).filter(Boolean), t = null, cand = [];
    lineas.forEach(function (l, i) {
      var min = minutosDe(l.match(RE_DUR));
      if (min && min <= 1440) { cand.push(min); if (t === null && (CLAVE.test(l) || (lineas[i - 1] && CLAVE.test(lineas[i - 1])))) t = min; }
    });
    return t !== null ? t : cand.length ? Math.max.apply(null, cand) : null;
  }
  function preparar(f) {
    return new Promise(function (ok, ko) {
      var img = new Image();
      img.onload = function () {
        var esc = Math.min(2.5, Math.max(1, 1400 / img.width)), c = document.createElement("canvas");
        c.width = Math.round(img.width * esc); c.height = Math.round(img.height * esc);
        var x = c.getContext("2d"); x.drawImage(img, 0, 0, c.width, c.height);
        var d = x.getImageData(0, 0, c.width, c.height), p = d.data, s = 0;
        for (var i = 0; i < p.length; i += 4) { var g = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2]; p[i] = p[i + 1] = p[i + 2] = g; s += g; }
        if (s / (p.length / 4) < 120) for (var j = 0; j < p.length; j += 4) { p[j] = p[j + 1] = p[j + 2] = 255 - p[j]; }
        x.putImageData(d, 0, 0); ok(c);
      };
      img.onerror = ko; img.src = URL.createObjectURL(f);
    });
  }
  $("archivo").addEventListener("change", function () {
    var f = this.files[0]; if (!f) return;
    $("vista").src = URL.createObjectURL(f); $("vista").hidden = false;
    var est = $("estadoOcr"); est.textContent = "leyendo tu captura…";
    if (!window.Tesseract) { est.textContent = "no hemos podido leerla: escríbelo abajo."; return; }
    Promise.all([window.Tesseract.createWorker("spa", 1, { workerPath: "/ocr/worker.min.js", corePath: "/ocr/core", langPath: "/ocr/lang", gzip: true }), preparar(f)])
      .then(function (r) { return r[0].recognize(r[1]).then(function (res) { r[0].terminate(); return res; }); })
      .then(function (res) {
        var t = total(res.data.text || "");
        if (t) { $("hoyH").value = Math.floor(t / 60); $("hoyM").value = t % 60; est.textContent = "leído. Revisa que sea correcto."; }
        else est.textContent = "no hemos podido leerla: escríbelo abajo.";
      })
      .catch(function () { est.textContent = "no hemos podido leerla: escríbelo abajo."; });
  });

  var texto = "";
  $("btnComparar").addEventListener("click", function () {
    var a = (+$("antesH").value || 0) * 60 + (+$("antesM").value || 0), h = (+$("hoyH").value || 0) * 60 + (+$("hoyM").value || 0);
    var err = $("error"); err.hidden = true;
    if (!(a > 0) || !(h > 0)) { err.textContent = "Pon tu tiempo del día 1 y el de hoy."; err.hidden = false; return; }
    var dif = a - h, pct = Math.round(dif / a * 100), horasAno = dif / 60 * 365;
    $("resTitular").innerHTML = dif > 0
      ? '<span class="borroso">' + hm(a) + ' → ' + hm(h) + '</span><br>has recuperado ' + hm(dif) + ' al día.'
      : dif < 0 ? 'hoy has usado ' + hm(dif) + ' más.<br><span class="borroso">tres días son poco. lo importante es que ahora lo ves.</span>'
      : 'igual que el día 1.<br><span class="borroso">ahora ya sabes dónde mirar.</span>';
    $("resDatos").innerHTML = dif > 0
      ? '<div class="dato"><div class="num">' + pct + ' %</div><div class="txt">menos que el día 1</div></div>' +
        '<div class="dato"><div class="num">' + fmt.format(Math.round(horasAno)) + '</div><div class="txt">horas al año recuperadas si sigues así</div></div>' +
        '<div class="dato grande"><div class="num">' + redondo(horasAno / 24) + '</div><div class="txt">días enteros al año, para ti</div></div>'
      : "";
    texto = dif > 0 ? "He recuperado " + hm(dif) + " al día en 3 días con el reto de @modofoco.official" : "He hecho el reto de 3 días de @modofoco.official";
    $("resultado").hidden = false;
    $("resultado").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  $("btnCopiar").addEventListener("click", function () {
    var t = document.querySelector(".toast");
    var ok = function () { if (t) { t.textContent = "copiado"; t.classList.add("ver"); setTimeout(function () { t.classList.remove("ver"); }, 2000); } };
    if (navigator.clipboard) navigator.clipboard.writeText(texto).then(ok, ok); else ok();
  });
})();
