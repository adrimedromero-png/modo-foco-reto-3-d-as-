// Modo Foco · acceso al reto de 30 días.
// La app manda un código y, si vale, recibe los textos del reto. Sin código válido no sale nada.
//
// Cuando exista el pago con Stripe se conecta en `api/_vale.js`: el enlace de pago vuelve a /app?pago={CHECKOUT_SESSION_ID},
// aquí se consulta esa sesión con STRIPE_SECRET_KEY (variable de entorno, nunca en el código) y se comprueba que está pagada.
const vale = require("./_vale.js");
const contenido = require("./_reto30.js");

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") { res.status(405).json({ ok: false }); return; }
  try {
    let b = req.body || {};
    if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = {}; } }
    const quien = await vale(b.codigo);
    if (!quien) { res.status(403).json({ ok: false }); return; }
    res.status(200).json({ ok: true, prueba: quien.prueba, todo: quien.todo, contenido });
  } catch (e) {
    console.error("acceso", e && e.message);
    res.status(500).json({ ok: false });
  }
};
