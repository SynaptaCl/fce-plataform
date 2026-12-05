"use server";

import { requireContext } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { dbError, type ActionResult } from "@/lib/modules/guards";
import { log } from "@/lib/logger";

const TABLA = "profesional_instrumentos_favoritos";

export interface FavoritosInstrumentos {
  /** false si el usuario no puede marcar favoritos (sin perfil, rol o tabla). */
  disponible: boolean;
  idsInstrumento: string[];
}

export async function getInstrumentosFavoritos(): Promise<ActionResult<FavoritosInstrumentos>> {
  const { supabase, idClinica, rol, profesionalId } = await requireContext();
  const sinFavoritos = { success: true as const, data: { disponible: false, idsInstrumento: [] } };

  if (!profesionalId || rol !== "profesional") return sinFavoritos;

  const { data, error } = await supabase
    .from(TABLA)
    .select("id_instrumento")
    .eq("id_profesional", profesionalId)
    .eq("id_clinica", idClinica);

  // Los favoritos son opcionales: un fallo no debe impedir aplicar instrumentos.
  if (error) {
    log("warn", { action: "instrumentos_favoritos_lectura", id_clinica: idClinica, code: error.code });
    return sinFavoritos;
  }

  return {
    success: true,
    data: { disponible: true, idsInstrumento: (data ?? []).map((f) => f.id_instrumento as string) },
  };
}

export async function marcarInstrumentoFavorito(
  idInstrumento: string,
  favorito: boolean,
): Promise<ActionResult> {
  const { supabase, user, idClinica, rol, profesionalId } = await requireContext();

  if (!profesionalId || rol !== "profesional") {
    return { success: false, error: "Solo un profesional puede guardar favoritos." };
  }

  const { error } = favorito
    ? await supabase.from(TABLA).upsert(
        { id_profesional: profesionalId, id_instrumento: idInstrumento, id_clinica: idClinica },
        { onConflict: "id_profesional,id_instrumento", ignoreDuplicates: true },
      )
    : await supabase
        .from(TABLA)
        .delete()
        .eq("id_profesional", profesionalId)
        .eq("id_instrumento", idInstrumento)
        .eq("id_clinica", idClinica);

  if (error) return dbError("instrumentos_favoritos", error, { id_clinica: idClinica });

  await logAudit({
    supabase,
    actorId: user.id,
    accion: favorito ? "agregar_instrumento_favorito" : "quitar_instrumento_favorito",
    tipoEvento: favorito ? "create" : "delete",
    tablaAfectada: TABLA,
    registroId: idInstrumento,
    idClinica,
  });

  return { success: true, data: undefined };
}
