/**
 * ADJ-1 — tolera la ventana pre-migration (deploy antes que 20261114_01):
 * la tabla fce_adjuntos todavía no existe.
 *
 * Se compara por código, no por texto: PostgREST responde PGRST205
 * ("Could not find the table ... in the schema cache") y Postgres 42P01.
 * Cualquier otro error (permisos, columnas, red) NO se tolera.
 */
export function esTablaAdjuntosAusente(error: { code?: string; message?: string } | null): boolean {
  return error?.code === "PGRST205" || error?.code === "42P01";
}
