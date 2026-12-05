'use client';

import { useState, useEffect, type ComponentType } from "react";
import { EscalaSimpleRenderer } from "@/components/clinico/EscalaSimpleRenderer";
import { RegistroResultadoExterno } from "@/components/clinico/RegistroResultadoExterno";
import { getCustomComponentLoader } from "@/lib/instrumentos/registry-custom";
import { getCatalogoInstrumentos, aplicarInstrumento } from "@/app/actions/clinico/instrumentos";
import { ordenarCatalogo } from "@/lib/instrumentos/catalogo";
import type { InstrumentoSchema, InstrumentoCustomProps } from "@/types/instrumento";

interface InstrumentoLauncherProps {
  encuentroId: string;
  patientId: string;
  especialidad: string;
  onGuardado?: () => void;
  trigger?: React.ReactNode;
  instrumentosSugeridos?: string[];
  idsFavoritos?: string[];
  /** Omitido si el usuario no puede guardar favoritos. */
  onAlternarFavorito?: (idInstrumento: string) => void;
  errorFavorito?: string | null;
  // Controlled-mode props (used by InstrumentosPanel for badge preselection)
  openControlado?: boolean;
  onCerrar?: () => void;
  codigoPreseleccionado?: string;
}

export function InstrumentoLauncher({
  encuentroId,
  patientId,
  especialidad,
  onGuardado,
  trigger,
  instrumentosSugeridos = [],
  idsFavoritos = [],
  onAlternarFavorito,
  errorFavorito,
  openControlado,
  onCerrar,
  codigoPreseleccionado,
}: InstrumentoLauncherProps) {
  const [open, setOpen] = useState(false);
  const [catalogo, setCatalogo] = useState<InstrumentoSchema[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [instrumentoSeleccionado, setInstrumentoSeleccionado] = useState<InstrumentoSchema | null>(null);
  const [respuestas, setRespuestas] = useState<Record<string, number | string>>({});
  const [notas, setNotas] = useState("");
  const [mostrarEnTimeline, setMostrarEnTimeline] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [CustomComp, setCustomComp] = useState<ComponentType<InstrumentoCustomProps> | null>(null);
  const [instrumentoNoDisponible, setInstrumentoNoDisponible] = useState(false);

  // In controlled mode the parent owns open state; in uncontrolled mode the internal state owns it.
  const resolvedOpen = openControlado !== undefined ? openControlado : open;

  useEffect(() => {
    if (!resolvedOpen) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    getCatalogoInstrumentos(especialidad).then((result) => {
      if (result.success) setCatalogo(result.data);
      setLoading(false);
    });
  }, [resolvedOpen, especialidad]);

  // Auto-select preseleccionado instrument once catalog loads
  useEffect(() => {
    if (!resolvedOpen || !codigoPreseleccionado || catalogo.length === 0 || instrumentoSeleccionado) return;
    const match = catalogo.find((i) => i.codigo === codigoPreseleccionado);
    if (match) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setInstrumentoSeleccionado(match);
      setRespuestas({});
      setNotas("");
      setMostrarEnTimeline(true);
      setError(null);
      setInstrumentoNoDisponible(false);
    } else {
      setInstrumentoNoDisponible(true);
    }
  }, [resolvedOpen, codigoPreseleccionado, catalogo, instrumentoSeleccionado]);

  // Reset state when controlled modal closes from outside
  useEffect(() => {
    if (openControlado !== undefined && !openControlado) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setInstrumentoSeleccionado(null);
      setRespuestas({});
      setNotas("");
      setQuery("");
      setError(null);
      setCustomComp(null);
      setInstrumentoNoDisponible(false);
      setCatalogo([]);
    }
  }, [openControlado]);

  useEffect(() => {
    if (
      !instrumentoSeleccionado ||
      instrumentoSeleccionado.tipo_renderer !== "componente_custom"
    ) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCustomComp(null);
      return;
    }
    const loader = getCustomComponentLoader(instrumentoSeleccionado.componente_id ?? "");
    if (!loader) return;
    loader().then((mod) => setCustomComp(() => mod.default));
  }, [instrumentoSeleccionado]);

  const codigosFavoritos = catalogo.filter((i) => idsFavoritos.includes(i.id)).map((i) => i.codigo);
  const catalogoFiltrado = ordenarCatalogo(catalogo, codigosFavoritos, instrumentosSugeridos).filter(
    (i) =>
      i.nombre.toLowerCase().includes(query.toLowerCase()) ||
      i.codigo.toLowerCase().includes(query.toLowerCase()),
  );

  function seleccionar(instrumento: InstrumentoSchema) {
    setInstrumentoSeleccionado(instrumento);
    setRespuestas({});
    setNotas("");
    setMostrarEnTimeline(true);
    setError(null);
  }

  async function handleGuardar() {
    if (!instrumentoSeleccionado) return;
    setGuardando(true);
    setError(null);
    const result = await aplicarInstrumento({
      encuentroId,
      patientId,
      instrumentoId: instrumentoSeleccionado.id,
      respuestas,
      notas: notas || undefined,
      mostrarEnTimeline,
    });
    setGuardando(false);
    if (!result.success) {
      setError(result.error);
      return;
    }
    onGuardado?.();
    handleClose();
  }

  function handleClose() {
    if (openControlado !== undefined) {
      onCerrar?.();
    } else {
      setOpen(false);
    }
    setInstrumentoSeleccionado(null);
    setRespuestas({});
    setNotas("");
    setQuery("");
    setError(null);
    setCustomComp(null);
    setInstrumentoNoDisponible(false);
  }

  return (
    <>
      {/* Trigger: only rendered in uncontrolled mode */}
      {openControlado === undefined && (
        <div onClick={() => setOpen(true)}>
          {trigger ?? (
            <button
              className="text-sm font-medium px-3 py-1.5 rounded-md"
              style={{ background: "var(--color-kp-accent)", color: "#fff" }}
            >
              Aplicar instrumento
            </button>
          )}
        </div>
      )}

      {resolvedOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div
            className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-lg shadow-xl"
            style={{ background: "var(--color-surface-1)" }}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between p-4 border-b"
              style={{ borderColor: "var(--color-kp-border)" }}
            >
              <h2
                className="text-base font-semibold"
                style={{ color: "var(--color-ink-1)" }}
              >
                {instrumentoSeleccionado
                  ? instrumentoSeleccionado.nombre
                  : "Seleccionar instrumento"}
              </h2>
              <button
                onClick={handleClose}
                className="text-lg leading-none"
                style={{ color: "var(--color-ink-3)" }}
                aria-label="Cerrar"
              >
                ×
              </button>
            </div>

            <div className="p-4 space-y-4">
              {/* Lista de catálogo */}
              {!instrumentoSeleccionado && (
                <>
                  {/* Banner: instrumento sugerido no disponible en este catálogo */}
                  {instrumentoNoDisponible && codigoPreseleccionado && (
                    <div
                      className="rounded-md px-3 py-2 text-sm"
                      style={{ background: "var(--color-kp-warning-lt, #FFF7ED)", color: "var(--color-ink-2)" }}
                    >
                      El instrumento <strong className="uppercase">{codigoPreseleccionado}</strong> no está disponible para esta especialidad todavía. Búscalo abajo o contacta al administrador.
                    </div>
                  )}
                  <input
                    type="text"
                    placeholder="Buscar instrumento..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="w-full px-3 py-2 rounded-md border text-sm"
                    style={{
                      borderColor: "var(--color-kp-border)",
                      color: "var(--color-ink-1)",
                    }}
                  />
                  {errorFavorito && (
                    <p className="text-xs" style={{ color: "var(--color-kp-danger)" }}>{errorFavorito}</p>
                  )}
                  {loading ? (
                    <p
                      className="text-sm text-center py-4"
                      style={{ color: "var(--color-ink-3)" }}
                    >
                      Cargando...
                    </p>
                  ) : catalogoFiltrado.length === 0 ? (
                    <p
                      className="text-sm text-center py-4"
                      style={{ color: "var(--color-ink-3)" }}
                    >
                      Sin resultados
                    </p>
                  ) : (
                    <ul
                      className="divide-y"
                      style={{ borderColor: "var(--color-kp-border)" }}
                    >
                      {catalogoFiltrado.map((instrumento) => (
                        <li key={instrumento.id} className="flex items-start gap-1">
                          {onAlternarFavorito && (
                            <button
                              type="button"
                              onClick={() => onAlternarFavorito(instrumento.id)}
                              aria-pressed={idsFavoritos.includes(instrumento.id)}
                              aria-label={`Favorito: ${instrumento.nombre}`}
                              title={idsFavoritos.includes(instrumento.id) ? "Quitar de favoritos" : "Agregar a favoritos"}
                              className="px-2 py-3 text-lg leading-none"
                              style={{
                                color: idsFavoritos.includes(instrumento.id)
                                  ? "var(--color-kp-warning)"
                                  : "var(--color-ink-3)",
                              }}
                            >
                              {idsFavoritos.includes(instrumento.id) ? "★" : "☆"}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => seleccionar(instrumento)}
                            className="flex-1 text-left px-2 py-3 hover:bg-gray-50 rounded"
                          >
                            <div className="flex items-center gap-2">
                              <p
                                className="text-sm font-medium"
                                style={{ color: "var(--color-ink-1)" }}
                              >
                                {instrumento.nombre}
                              </p>
                              {instrumentosSugeridos.includes(instrumento.codigo) && (
                                <span
                                  className="text-xs px-1.5 py-0.5 rounded font-medium"
                                  style={{ background: "var(--color-kp-accent-xs)", color: "var(--color-kp-primary)" }}
                                >
                                  Sugerido
                                </span>
                              )}
                            </div>
                            {instrumento.descripcion && (
                              <p
                                className="text-xs mt-0.5"
                                style={{ color: "var(--color-ink-3)" }}
                              >
                                {instrumento.descripcion}
                              </p>
                            )}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}

              {/* Renderer del instrumento seleccionado */}
              {instrumentoSeleccionado && (
                <>
                  <button
                    onClick={() => {
                      setInstrumentoSeleccionado(null);
                      setRespuestas({});
                      setInstrumentoNoDisponible(false);
                    }}
                    className="text-xs underline"
                    style={{ color: "var(--color-ink-3)" }}
                  >
                    ← Volver al catálogo
                  </button>

                  {instrumentoSeleccionado.tipo_renderer === "escala_simple" ? (
                    <EscalaSimpleRenderer
                      schema={instrumentoSeleccionado}
                      valor={respuestas}
                      onChange={setRespuestas}
                    />
                  ) : instrumentoSeleccionado.tipo_renderer === "registro_externo" ? (
                    <RegistroResultadoExterno
                      schema={instrumentoSeleccionado}
                      valor={respuestas}
                      onChange={setRespuestas}
                    />
                  ) : CustomComp ? (
                    <CustomComp
                      schema={instrumentoSeleccionado}
                      valor={respuestas}
                      onChange={setRespuestas}
                    />
                  ) : (
                    <p className="text-sm" style={{ color: "var(--color-ink-3)" }}>
                      Cargando componente...
                    </p>
                  )}

                  {/* Notas */}
                  <div>
                    <label
                      className="block text-sm font-medium mb-1"
                      style={{ color: "var(--color-ink-1)" }}
                    >
                      Notas (opcional)
                    </label>
                    <textarea
                      value={notas}
                      onChange={(e) => setNotas(e.target.value)}
                      rows={2}
                      className="w-full px-3 py-2 rounded-md border text-sm"
                      style={{
                        borderColor: "var(--color-kp-border)",
                        color: "var(--color-ink-1)",
                      }}
                    />
                  </div>

                  {/* Toggle mostrar en timeline */}
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={mostrarEnTimeline}
                      onChange={(e) => setMostrarEnTimeline(e.target.checked)}
                      className="accent-[var(--color-kp-accent)]"
                    />
                    <span className="text-sm" style={{ color: "var(--color-ink-2)" }}>
                      Mostrar en Timeline
                    </span>
                  </label>

                  {error && (
                    <p className="text-sm text-red-600">{error}</p>
                  )}

                  {/* Botones de acción */}
                  <div
                    className="flex justify-end gap-2 pt-2 border-t"
                    style={{ borderColor: "var(--color-kp-border)" }}
                  >
                    <button
                      onClick={handleClose}
                      className="text-sm px-4 py-2 rounded-md border"
                      style={{
                        borderColor: "var(--color-kp-border)",
                        color: "var(--color-ink-2)",
                      }}
                    >
                      Cancelar
                    </button>
                    <button
                      onClick={handleGuardar}
                      disabled={guardando}
                      className="text-sm px-4 py-2 rounded-md font-medium disabled:opacity-50"
                      style={{ background: "var(--color-kp-accent)", color: "#fff" }}
                    >
                      {guardando ? "Guardando..." : "Guardar"}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
