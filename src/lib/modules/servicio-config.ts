export interface ServicioContexto {
  instrumentosSugeridos: string[];
  nota?: string;
}

/**
 * Mapeo por palabras o frases completas del nombre del servicio (sin tildes,
 * en minúsculas). El primer match gana. Si no hay match, se usan los de la
 * especialidad. Servicios genéricos ("sesión de kinesiología") no se mapean a
 * propósito: deben ver la lista completa de su especialidad.
 */
const SERVICIO_KEYWORDS: Array<{ keywords: string[]; contexto: ServicioContexto }> = [
  {
    keywords: ["autismo", "tea", "ados", "adi-r"],
    contexto: {
      instrumentosSugeridos: ["ados2", "adir", "cars2"],
      nota: "Evaluación integral de autismo: aplicar ADOS-2 y ADI-R.",
    },
  },
  {
    keywords: ["tdah", "deficit atencional"],
    contexto: {
      instrumentosSugeridos: ["conners3", "brief2"],
      nota: "Evaluación de TDAH: Conners-3 y BRIEF-2 recomendados.",
    },
  },
  {
    keywords: ["wisc"],
    contexto: { instrumentosSugeridos: ["wisc5"], nota: "Psicometría WISC-V (niños)." },
  },
  {
    keywords: ["wais"],
    contexto: { instrumentosSugeridos: ["wais4"], nota: "Psicometría WAIS-IV (adultos). Registrar resultado." },
  },
  {
    keywords: ["plantillas ortopedicas"],
    contexto: { instrumentosSugeridos: ["eva"], nota: "Confección de plantillas: registrar evaluación de la marcha." },
  },
  {
    keywords: ["terapia de pareja", "terapia familiar", "terapia de familia"],
    contexto: { instrumentosSugeridos: [], nota: "Terapia de pareja/familiar: nota libre, sin instrumentos por defecto." },
  },
];

function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

function contienePalabra(texto: string, keyword: string): boolean {
  const escapada = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${escapada}($|[^a-z0-9])`).test(texto);
}

/**
 * Devuelve el contexto sugerido por el nombre del servicio.
 * null si no hay match (el caller usa los instrumentos de la especialidad).
 */
export function getServicioContexto(nombreServicio: string | null): ServicioContexto | null {
  if (!nombreServicio) return null;
  const n = normalizar(nombreServicio);
  for (const entry of SERVICIO_KEYWORDS) {
    if (entry.keywords.some((kw) => contienePalabra(n, kw))) return entry.contexto;
  }
  return null;
}
