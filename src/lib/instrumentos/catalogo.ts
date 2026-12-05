/**
 * Funciones puras sobre el catálogo de instrumentos: qué sugerir y en qué orden.
 */

interface ItemCatalogo {
  codigo: string;
  nombre: string;
  orden?: number;
}

/**
 * Sugeridos a mostrar: los del servicio si alguno está disponible para la
 * especialidad; si no, los de la especialidad. Una lista de servicio vacía es
 * deliberada ("sin instrumentos") y se respeta.
 */
export function resolverSugeridos(
  delServicio: string[] | null,
  deEspecialidad: string[],
  catalogo: ItemCatalogo[],
): string[] {
  const disponibles = new Set(catalogo.map((i) => i.codigo));
  const filtrar = (codigos: string[]) => codigos.filter((c) => disponibles.has(c));

  if (delServicio) {
    if (delServicio.length === 0) return [];
    const validos = filtrar(delServicio);
    if (validos.length > 0) return validos;
  }
  return filtrar(deEspecialidad);
}

/** Favoritos primero, luego sugeridos, luego el resto por `orden` y nombre. */
export function ordenarCatalogo<T extends ItemCatalogo>(
  catalogo: T[],
  favoritos: string[],
  sugeridos: string[],
): T[] {
  const grupo = (i: T) =>
    favoritos.includes(i.codigo) ? 0 : sugeridos.includes(i.codigo) ? 1 : 2;

  return [...catalogo].sort(
    (a, b) =>
      grupo(a) - grupo(b) ||
      (a.orden ?? 0) - (b.orden ?? 0) ||
      a.nombre.localeCompare(b.nombre, "es"),
  );
}
