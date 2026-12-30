/* MODO FOCO · los días del reto: tu número, las tareas que se marcan y la cabecera. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var leer = function (k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
  var guardar = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  var dia = document.body.dataset.dia || "1";

  /* cabecera opaca al bajar */
  var cab = document.querySelector(".cabecera");
  var sol = function () { cab.classList.toggle("solida", scrollY > 40); };
  addEventListener("scroll", sol, { passive: true }); sol();

  /* tu número: el último informe del analizador, guardado en este navegador */
  var inf = leer("mf_informe") || leer("mf_primera");
  if (inf && inf.min > 0 && $("conNumero")) {
    $("sinNumero").hidden = true; $("conNumero").hidden = false;
    var dias = inf.min / 60 * 365 / 24, n = Math.min(365, Math.round(dias));
    var h = Math.floor(inf.min / 60), m = inf.min % 60;
    $("cifraNota").textContent = "Con tus " + h + " h " + (m ? m + " min " : "") + "al día. Tu captura de hoy es tu punto de partida: el día 3 la comparamos.";
    var ano = CINE.ano($("ano")), hecho = false, cifra = $("cifra");
    $("fecha").textContent = n >= 365 ? "El año entero, día y noche." : "Como no soltarlo del 1 de enero al " + CINE.fecha(Math.max(1, n)) + ", día y noche.";
    var lanzar = function () {
      if (hecho) return; hecho = true;
      ano.apaga(n, 2600, function (e) { cifra.textContent = Math.round(dias * e); });
    };
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { lanzar(); o.disconnect(); } }, { threshold: .35 }).observe($("conNumero"));
    } else lanzar();
  }

  /* pestañas iPhone / Android */
  document.querySelectorAll("[data-so]").forEach(function (b) {
    b.addEventListener("click", function () {
      document.querySelectorAll("[data-so]").forEach(function (x) { x.setAttribute("aria-selected", x === b ? "true" : "false"); });
      document.querySelectorAll("[data-so-panel]").forEach(function (p) { p.hidden = p.dataset.soPanel !== b.dataset.so; });
    });
  });
  if (/android/i.test(navigator.userAgent)) { var a = document.querySelector('[data-so="android"]'); if (a) a.click(); }

  /* tareas marcadas, guardadas por día */
  var clave = "mf_dia" + dia, estado = leer(clave) || {};
  var cajas = document.querySelectorAll("[data-t]");
  function pintar() {
    var total = cajas.length, hechas = 0;
    cajas.forEach(function (c) { if (c.checked) hechas++; var m = document.querySelector('[data-m="' + c.dataset.t + '"]'); if (m) m.classList.toggle("hecho", c.checked); });
    if (hechas === total && $("cierreTitulo")) {
      $("cierreTitulo").innerHTML = 'día ' + dia + ', <span class="caja clara">hecho.</span>';
      $("cierreTxt").textContent = "Lo has hecho todo. Fíjate en cómo te sientes al acostarte: es lo que vas a contar mañana.";
    }
  }
  // un día cuenta como hecho cuando están todas sus casillas
  var _pintar = pintar;
  pintar = function () {
    _pintar();
    var todas = Array.prototype.every.call(cajas, function (c) { return c.checked || c.dataset.t === "manana"; });
    if (cajas.length && todas !== !!estado._hecho) { estado._hecho = todas; guardar(clave, estado); }
    document.querySelectorAll("[data-dia-hecho]").forEach(function (m) {
      var d = m.dataset.diaHecho, e = d === dia ? estado : leer("mf_dia" + d) || {};
      m.classList.toggle("hecho", !!e._hecho);
    });
  };
  cajas.forEach(function (c) {
    c.checked = !!estado[c.dataset.t];
    c.addEventListener("change", function () { estado[c.dataset.t] = c.checked; guardar(clave, estado); pintar(); });
  });
  pintar();

  /* día 2 · cómo fue ayer */
  var RESP = {
    bien: "Eso es. No hacía falta nada más: estar. Hoy vamos un paso más allá.",
    raro: "Normal. Llevas años con el móvil en la mesa: lo raro es lo nuevo. La segunda vez cuesta menos.",
    no: "No pasa nada. No va de hacerlo perfecto, va de darte cuenta. Esta noche tienes otra cena: pruébalo ahí."
  };
  document.querySelectorAll("[data-ayer]").forEach(function (b) {
    var marcar = function () {
      document.querySelectorAll("[data-ayer]").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      $("respAyer").textContent = RESP[b.dataset.ayer]; $("respAyer").hidden = false;
    };
    b.addEventListener("click", function () { estado.ayer = b.dataset.ayer; guardar(clave, estado); marcar(); });
    if (estado.ayer === b.dataset.ayer) marcar();
  });
  var d1 = leer("mf_dia1");
  if ($("resumenAyer") && d1) {
    var n1 = ["compra", "cena", "correa"].filter(function (k) { return d1[k]; }).length;
    $("resumenAyer").textContent = "Ayer marcaste " + n1 + " de 3 cosas." + (n1 === 3 ? " Día 1 completo." : "");
    $("resumenAyer").hidden = false;
  }

  /* día 2 · el reto en directo: una cuenta atrás que se corta si sales de la página */
  if ($("pausa")) {
    var min = 5, fin = 0, tic = 0, bloqueo = null;
    var caja = document.querySelector('[data-t="directo"]');
    var mmss = function (s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2); };
    var parar = function () {
      clearInterval(tic); $("pausa").classList.remove("corriendo"); $("pausaBtn").textContent = "empezar";
      if (bloqueo) { bloqueo.release().catch(function () {}); bloqueo = null; }
    };
    var reset = function () { $("cuenta").textContent = mmss(min * 60); $("aro").style.setProperty("--p", 0); };
    document.querySelectorAll("[data-min]").forEach(function (b) {
      b.addEventListener("click", function () {
        min = +b.dataset.min; reset();
        document.querySelectorAll("[data-min]").forEach(function (x) { x.className = "btn " + (x === b ? "btn-claro" : "btn-vidrio"); });
      });
    });
    $("pausaBtn").addEventListener("click", function () {
      if (fin) { fin = 0; parar(); reset(); $("pausaTxt").textContent = "Lo has dejado. Cuando quieras, otra vez."; return; }
      fin = Date.now() + min * 60000; $("pausa").classList.add("corriendo"); $("pausaBtn").textContent = "parar";
      $("pausaTxt").textContent = "Deja el móvil. Respira con el círculo. Mira a tu alrededor.";
      if (navigator.wakeLock) navigator.wakeLock.request("screen").then(function (w) { bloqueo = w; }).catch(function () {});
      tic = setInterval(function () {
        var q = (fin - Date.now()) / 1000;
        $("cuenta").textContent = mmss(q); $("aro").style.setProperty("--p", 1 - q / (min * 60));
        if (q <= 0) {
          fin = 0; parar(); $("cuenta").textContent = "hecho";
          $("pausaTxt").textContent = min + " minutos sin tocarlo. ¿Qué te ha venido a la cabeza? Eso es lo que te estabas perdiendo.";
          caja.checked = true; caja.dispatchEvent(new Event("change"));
        }
      }, 250);
    });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden && fin) { fin = 0; parar(); reset(); $("pausaTxt").textContent = "Has salido antes de tiempo. No pasa nada: es justo lo que estamos entrenando. Prueba otra vez."; }
    });
    if (caja.checked) $("pausaTxt").textContent = "Ya lo superaste. Puedes repetirlo cuando quieras.";
    reset();
  }

  /* día 3 · lo pospuesto */
  if ($("loPospuesto")) {
    $("loPospuesto").value = estado.pospuesto || "";
    $("loPospuesto").addEventListener("input", function () { estado.pospuesto = this.value; guardar(clave, estado); });
  }

  /* día 3 · antes y después, y la imagen para historias */
  if ($("btnComparar")) {
    var antes = leer("mf_primera") || inf, hm = function (m) { m = Math.abs(Math.round(m)); var h = Math.floor(m / 60), r = m % 60; return (h ? h + " h " : "") + (r || !h ? r + " min" : ""); };
    if (antes && antes.min) {
      $("antesH").value = Math.floor(antes.min / 60); $("antesM").value = antes.min % 60;
      $("antesTxt").textContent = "Lo que guardaste el " + antes.fecha.split("-").reverse().join("/") + " (puedes corregirlo):";
    }
    if (estado.hoy) { $("hoyH").value = Math.floor(estado.hoy / 60); $("hoyM").value = estado.hoy % 60; }
    var res = null;
    $("btnComparar").addEventListener("click", function () {
      var a = (+$("antesH").value || 0) * 60 + (+$("antesM").value || 0), h = (+$("hoyH").value || 0) * 60 + (+$("hoyM").value || 0);
      $("errorComp").hidden = true;
      if (!(a > 0) || !(h > 0) || a > 1440 || h > 1440) { $("errorComp").textContent = "Pon tu tiempo del día 1 y el de hoy."; $("errorComp").hidden = false; return; }
      estado.hoy = h; estado.antes = a; guardar(clave, estado);
      var dif = a - h, dias = dif / 60 * 365 / 24;
      res = { a: a, h: h, dif: dif, dias: dias };
      $("resTitular").innerHTML = dif > 0
        ? '<span class="borroso">' + hm(a) + " → " + hm(h) + '</span>has recuperado <span class="caja clara">' + hm(dif) + " al día.</span>"
        : dif < 0 ? '<span class="borroso">' + hm(a) + " → " + hm(h) + "</span>hoy ha sido más. <span class=\"caja clara\">y ahora lo ves.</span>"
        : "igual que el día 1. <span class=\"caja clara\">y ahora lo ves.</span>";
      $("resTxt").textContent = dif > 0
        ? "Si sigues así, son " + Math.round(dias) + " días enteros al año que vuelven a ser tuyos."
        : "Tres días son poco para que cambie el número. Lo que sí ha cambiado es que ahora sabes dónde se va tu tiempo, y eso es lo primero.";
      $("resultado").hidden = false;
      $("resultado").scrollIntoView({ behavior: CINE.reduce ? "auto" : "smooth", block: "start" });
    });
    $("btnHistoria").addEventListener("click", function () {
      if (!res) return;
      var c = document.createElement("canvas"); c.width = 1080; c.height = 1920;
      var x = c.getContext("2d");
      x.fillStyle = "#0D0C0B"; x.fillRect(0, 0, 1080, 1920);
      x.fillStyle = "#C4BFB7"; x.font = '600 44px Inter, sans-serif'; x.fillText("reto de 3 días · modo foco", 90, 220);
      x.fillStyle = "#F3F1EC"; x.font = '900 120px "Inter Display", sans-serif';
      var lineas = res.dif > 0 ? ["he recuperado", hm(res.dif), "al día."] : ["3 días", "mirando de", "frente."];
      lineas.forEach(function (l, i) {
        var y = 700 + i * 150;
        if (i === 1) { var w = x.measureText(l).width; x.fillStyle = "#F3F1EC"; x.fillRect(80, y - 112, w + 40, 145); x.fillStyle = "#141312"; x.fillText(l, 100, y); x.fillStyle = "#F3F1EC"; }
        else x.fillText(l, 90, y);
      });
      x.fillStyle = "#C4BFB7"; x.font = '400 50px Inter, sans-serif';
      x.fillText(hm(res.a) + "  →  " + hm(res.h), 90, 1250);
      if (res.dif > 0) x.fillText(Math.round(res.dias) + " días al año, de vuelta.", 90, 1330);
      x.fillStyle = "#F3F1EC"; x.font = '600 46px Inter, sans-serif'; x.fillText("@modofoco.official", 90, 1760);
      c.toBlob(function (b) {
        var f = new File([b], "modo-foco-antes-despues.png", { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f] }).catch(function () {}); return; }
        var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = f.name; a.click();
      }, "image/png");
      var cj = document.querySelector('[data-t="comparado"]'); if (cj) { cj.checked = true; cj.dispatchEvent(new Event("change")); }
    });
  }
})();
