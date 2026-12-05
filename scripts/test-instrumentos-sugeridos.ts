/**
 * test-instrumentos-sugeridos.ts
 *
 * Sugerencias de instrumentos por servicio/especialidad y orden del catálogo.
 * Sin DB.
 *
 * USO: npm run test:instrumentos-sugeridos
 */

import { getServicioContexto } from "../src/lib/modules/servicio-config";
import { ordenarCatalogo, resolverSugeridos } from "../src/lib/instrumentos/catalogo";

let fallos = 0;
function check(nombre: string, ok: boolean) {
  console.log(`${ok ? "✅" : "❌"} ${nombre}`);
  if (!ok) fallos++;
}
const sugeridos = (servicio: string) => getServicioContexto(servicio)?.instrumentosSugeridos;
const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// ── Coincidencia por palabra completa ───────────────────────────────────────
check("ADOS-2 sugiere set de autismo", sugeridos("Test ADOS-2")?.includes("ados2") === true);
check("ADI-R sugiere set de autismo", sugeridos("Test ADI-R")?.includes("adir") === true);
check("'cuidados' no calza con 'ados'", getServicioContexto("Cuidados paliativos") === null);
check("'Medicina familiar' no borra sugerencias", getServicioContexto("Consulta medicina familiar") === null);
check("'Terapia familiar' sigue sin instrumentos", igual(sugeridos("Terapia familiar"), []));
check("tilde indiferente (TDAH / déficit)", sugeridos("Evaluacion deficit atencional")?.includes("conners3") === true);

// ── WAIS es adultos, no WPPSI ───────────────────────────────────────────────
check("WAIS sugiere wais4", igual(sugeridos("Evaluación WAIS"), ["wais4"]));
check("WISC sigue en wisc5", igual(sugeridos("Evaluación WISC"), ["wisc5"]));

// ── Servicios genéricos no pisan la lista de la especialidad ────────────────
check("Sesión de kinesiología usa especialidad", getServicioContexto("Evaluación kinesiológica") === null);
check("Control nutricional usa especialidad", getServicioContexto("Control nutricional") === null);

// ── Sugeridos filtrados por catálogo disponible ─────────────────────────────
const catalogo = [
  { codigo: "eva", nombre: "EVA", orden: 10 },
  { codigo: "barthel", nombre: "Barthel", orden: 20 },
  { codigo: "ados2", nombre: "ADOS-2", orden: 30 },
  { codigo: "berg", nombre: "Berg", orden: 40 },
];
check(
  "descarta sugeridos no disponibles",
  igual(resolverSugeridos(["ados2", "adir"], ["eva"], catalogo), ["ados2"]),
);
check(
  "si ninguno del servicio está, cae a la especialidad",
  igual(resolverSugeridos(["adir", "cars2"], ["eva", "berg"], catalogo), ["eva", "berg"]),
);
check("sin contexto de servicio usa especialidad", igual(resolverSugeridos(null, ["barthel"], catalogo), ["barthel"]));
check("servicio con lista vacía se respeta", igual(resolverSugeridos([], ["eva"], catalogo), []));

// ── Orden: favoritos > sugeridos > orden de catálogo ────────────────────────
check(
  "favoritos, luego sugeridos, luego orden",
  igual(
    ordenarCatalogo(catalogo, ["berg"], ["ados2"]).map((i) => i.codigo),
    ["berg", "ados2", "eva", "barthel"],
  ),
);
check("no muta el arreglo original", catalogo[0].codigo === "eva");

console.log(fallos === 0 ? "\nOK" : `\n${fallos} fallo(s)`);
process.exit(fallos === 0 ? 0 : 1);
