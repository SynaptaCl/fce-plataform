export interface InstrumentoSchema {
  id: string;
  codigo: string;
  nombre: string;
  descripcion?: string;
  version: string;
  especialidades: string[];
  tipo_renderer: "escala_simple" | "componente_custom" | "registro_externo";
  schema_items?: SchemaItems;
  componente_id?: string;
  interpretacion?: InterpretacionRango[];
  activo: boolean;
  orden?: number;
}

export interface SchemaItems {
  items: SchemaItem[];
  calculo: "suma" | "promedio" | "max" | "min";
}

export interface SchemaItem {
  codigo: string;
  label: string;
  opciones: { label: string; valor: number }[];
}

export interface InterpretacionRango {
  min: number;
  max: number;
  label: string;
  color: "red" | "orange" | "yellow" | "green" | "blue";
}

export interface InstrumentoAplicado {
  id: string;
  id_instrumento: string;
  instrumento?: InstrumentoSchema;
  respuestas: Record<string, number | string>;
  puntaje_total: number | null;
  interpretacion: string | null;
  notas?: string;
  mostrar_en_timeline: boolean;
  aplicado_por: string;
  aplicado_at: string;
}

export interface InstrumentoCustomProps {
  schema: InstrumentoSchema;
  valor: Record<string, number | string>;
  onChange: (valor: Record<string, number | string>) => void;
  readOnly?: boolean;
}

export interface RegistroExternoResultado {
  modulo_version?: string;
  puntaje_general?: string;
  subescalas?: { label: string; valor: string }[];
  clasificacion?: string;
  observaciones?: string;
  adjunto_url?: string;
}
