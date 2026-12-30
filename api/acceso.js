// Modo Foco · acceso al reto de 30 días.
// La app manda un código y, si vale, recibe los textos del reto. Sin código válido no sale nada.
//
// Cuando exista el pago con Stripe se conecta en `vale()`: el enlace de pago vuelve a /app?pago={CHECKOUT_SESSION_ID},
// aquí se consulta esa sesión con STRIPE_SECRET_KEY (variable de entorno, nunca en el código) y se comprueba que está pagada.
const { scrypt, timingSafeEqual } = require("crypto");
const codigos = require("./_codigos.js");
const contenido = require("./_reto30.js");

const HUELLAS = [...codigos.prueba.map((h) => [h, true]), ...codigos.venta.map((h) => [h, false])].map(([h, prueba]) => ({ h: Buffer.from(h, "hex"), prueba }));

function huella(codigo) {
  return new Promise((ok, mal) => scrypt(codigo, "modo-foco-reto-30", 24, { N: 16384, r: 8, p: 1 }, (e, h) => (e ? mal(e) : ok(h))));
}

async function vale(entrada) {
  // da igual escribirlo en minúsculas, con espacios o sin guiones
  const codigo = String(entrada || "").slice(0, 60).toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!/^MF[A-HJKMNP-Z2-9]{12}$/.test(codigo)) return null;
  const h = await huella(codigo);
  return HUELLAS.find((x) => timingSafeEqual(x.h, h)) || null;
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") { res.status(405).json({ ok: false }); return; }
  try {
    let b = req.body || {};
    if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = {}; } }
    const quien = await vale(b.codigo);
    if (!quien) { res.status(403).json({ ok: false }); return; }
    res.status(200).json({ ok: true, prueba: quien.prueba, contenido });
  } catch (e) {
    console.error("acceso", e && e.message);
    res.status(500).json({ ok: false });
  }
};
