'use client';

import { useState, useEffect, useCallback } from "react";
import { InstrumentoLauncher } from "@/components/clinico/InstrumentoLauncher";
import { InstrumentoResultadoCard } from "@/components/clinico/InstrumentoResultadoCard";
import { getCatalogoInstrumentos, getInstrumentosAplicados } from "@/app/actions/clinico/instrumentos";
import {
  getInstrumentosFavoritos,
  marcarInstrumentoFavorito,
} from "@/app/actions/clinico/instrumentos-favoritos";
import { resolverSugeridos } from "@/lib/instrumentos/catalogo";
import { getEspecialidadConfig } from "@/lib/modules/especialidad-config";
import type { InstrumentoAplicado, InstrumentoSchema } from "@/types/instrumento";

interface InstrumentosPanelProps {
  encuentroId: string;
  patientId: string;
  especialidad: string;
  encuentroFinalizado: boolean;
  /** Sugeridos por el servicio de la cita; null/omitido = usar los de la especialidad. */
  sugeridosServicio?: string[] | null;
}

export function InstrumentosPanel({
  encuentroId,
  patientId,
  especialidad,
  encuentroFinalizado,
  sugeridosServicio = null,
}: InstrumentosPanelProps) {
  const [instrumentos, setInstrumentos] = useState<InstrumentoAplicado[]>([]);
  const [loading, setLoading] = useState(true);
  const [launcherAbierto, setLauncherAbierto] = useState(false);
  const [codigoPre, setCodigoPre] = useState<string | undefined>(undefined);
  const [catalogo, setCatalogo] = useState<InstrumentoSchema[]>([]);
  const [idsFavoritos, setIdsFavoritos] = useState<string[]>([]);
  const [puedeMarcar, setPuedeMarcar] = useState(false);
  const [errorFavorito, setErrorFavorito] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setLoading(true);
    const result = await getInstrumentosAplicados(encuentroId);
    if (result.success) setInstrumentos(result.data);
    setLoading(false);
  }, [encuentroId]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { cargar(); }, [cargar]);

  useEffect(() => {
    getCatalogoInstrumentos(especialidad).then((result) => {
      if (result.success) setCatalogo(result.data);
    });
    getInstrumentosFavoritos().then((result) => {
      if (!result.success) return;
      setPuedeMarcar(result.data.disponible);
      setIdsFavoritos(result.data.idsInstrumento);
    });
  }, [especialidad]);

  const codigosFavoritos = catalogo.filter((i) => idsFavoritos.includes(i.id)).map((i) => i.codigo);
  const sugeridos = resolverSugeridos(
    sugeridosServicio,
    getEspecialidadConfig(especialidad).instrumentosSugeridos,
    catalogo,
  );
  // Accesos rápidos: favoritos del profesional primero, luego sugeridos.
  const accesos = [...codigosFavoritos, ...sugeridos.filter((c) => !codigosFavoritos.includes(c))];
  const etiqueta = (codigo: string) =>
    catalogo.find((i) => i.codigo === codigo)?.nombre.replace(" (registro de resultado)", "") ?? codigo;

  async function alternarFavorito(idInstrumento: string) {
    const favorito = !idsFavoritos.includes(idInstrumento);
    const aplicar = (marcar: boolean) =>
      setIdsFavoritos((prev) =>
        marcar ? [...prev, idInstrumento] : prev.filter((id) => id !== idInstrumento),
      );
    setErrorFavorito(null);
    aplicar(favorito);
    const result = await marcarInstrumentoFavorito(idInstrumento, favorito);
    if (!result.success) {
      aplicar(!favorito);
      setErrorFavorito(result.error);
    }
  }

  function abrirInstrumento(codigo?: string) {
    setCodigoPre(codigo);
    setLauncherAbierto(true);
  }

  function cerrarLauncher() {
    setLauncherAbierto(false);
    setCodigoPre(undefined);
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold" style={{ color: "var(--color-ink-1)" }}>
          Instrumentos aplicados
        </h3>
        {!encuentroFinalizado && (
          <button
            type="button"
            className="text-sm font-medium px-3 py-1.5 rounded-md"
            style={{ background: "var(--color-kp-accent)", color: "#fff" }}
            onClick={() => abrirInstrumento(undefined)}
          >
            Aplicar instrumento
          </button>
        )}
      </div>

      {accesos.length > 0 && (
        <div className="rounded-md p-2.5 space-y-1" style={{ background: "var(--color-kp-accent-xs)" }}>
          <p className="text-xs font-semibold" style={{ color: "var(--color-kp-primary)" }}>
            {codigosFavoritos.length > 0 ? "Favoritos y sugeridos" : "Sugeridos"}
          </p>
          <div className="flex flex-wrap gap-1">
            {accesos.map((codigo) =>
              encuentroFinalizado ? (
                <span
                  key={codigo}
                  className="text-xs px-2 py-0.5 rounded-full font-medium"
                  style={{ background: "var(--color-kp-primary)", color: "#fff", opacity: 0.6 }}
                >
                  {etiqueta(codigo)}
                </span>
              ) : (
                <button
                  key={codigo}
                  type="button"
                  onClick={() => abrirInstrumento(codigo)}
                  className="text-xs px-2 py-0.5 rounded-full font-medium text-left transition-opacity hover:opacity-80"
                  style={{ background: "var(--color-kp-primary)", color: "#fff" }}
                  title={`Aplicar ${etiqueta(codigo)}`}
                >
                  {codigosFavoritos.includes(codigo) ? "★ " : ""}{etiqueta(codigo)}
                </button>
              )
            )}
          </div>
        </div>
      )}

      {/* Launcher en modo controlado — el trigger vive en los botones de arriba */}
      {!encuentroFinalizado && (
        <InstrumentoLauncher
          encuentroId={encuentroId}
          patientId={patientId}
          especialidad={especialidad}
          onGuardado={cargar}
          instrumentosSugeridos={sugeridos}
          idsFavoritos={idsFavoritos}
          onAlternarFavorito={puedeMarcar ? alternarFavorito : undefined}
          errorFavorito={errorFavorito}
          openControlado={launcherAbierto}
          onCerrar={cerrarLauncher}
          codigoPreseleccionado={codigoPre}
        />
      )}

      {loading ? (
        <p className="text-xs text-center py-4" style={{ color: "var(--color-ink-3)" }}>Cargando...</p>
      ) : instrumentos.length === 0 ? (
        <p className="text-xs py-4 text-center" style={{ color: "var(--color-ink-3)" }}>
          Sin instrumentos aplicados en este encuentro
        </p>
      ) : (
        <div className="space-y-2">
          {instrumentos.map((i) => (
            <InstrumentoResultadoCard
              key={i.id}
              instrumento={i}
              encuentroFinalizado={encuentroFinalizado}
              onEliminado={cargar}
            />
          ))}
        </div>
      )}
    </div>
  );
}
