// Modo Foco · emails del reto de 30 días.
// Pone en Systeme.io la etiqueta que lee el programa de Gmail (los emails no salen de aquí).
//   momento "guia":   ha terminado la guía y ha pedido los emails
//   momento "inicio": ha empezado su día 1
const { sys, idEtiqueta, idContacto } = require("./_systeme.js");
const vale = require("./_vale.js");

const ETIQUETAS = { guia: "reto30", inicio: "reto30-en-marcha" };

module.exports = async (req, res) => {
  if (req.method !== "POST") { res.status(405).json({ ok: false }); return; }
  const key = process.env.SYSTEME_API_KEY;
  if (!key) { res.status(503).json({ ok: false, error: "sin-clave" }); return; }
  let b = req.body || {};
  if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = {}; } }
  const email = String(b.email || "").trim().toLowerCase().slice(0, 200);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !Object.hasOwn(ETIQUETAS, b.momento) || !b.acepto) { res.status(400).json({ ok: false, error: "datos" }); return; }
  try {
    const quien = await vale(b.codigo);
    if (!quien) { res.status(403).json({ ok: false }); return; }
    const contacto = await idContacto(email, "", key);
    // quien prueba con un código de prueba no espera al 7 de enero
    const nombres = [...(quien.prueba && b.momento === "guia" ? ["reto30-prueba"] : []), ETIQUETAS[b.momento]];
    for (const nombre of nombres) {
      const t = await sys("/contacts/" + contacto + "/tags", key, { method: "POST", body: JSON.stringify({ tagId: await idEtiqueta(nombre, key) }) });
      if (!t.ok && t.status !== 422) throw new Error("asignar " + t.status); // 422 = ya la tenía
    }
    res.status(200).json({ ok: true });
  } catch (e) {
    console.error("empezar", e.message);
    res.status(502).json({ ok: false, error: "systeme" });
  }
};
