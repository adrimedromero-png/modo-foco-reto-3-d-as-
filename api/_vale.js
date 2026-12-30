// ¿Este código abre el reto de 30 días? Devuelve null o { prueba: true/false, todo: true/false }.
const { scrypt, timingSafeEqual } = require("crypto");
const codigos = require("./_codigos.js");

const HUELLAS = [...codigos.prueba.map((h) => [h, true]), ...codigos.venta.map((h) => [h, false])].map(([h, prueba]) => ({ h: Buffer.from(h, "hex"), prueba, todo: codigos.todo.includes(h) }));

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

module.exports = vale;
