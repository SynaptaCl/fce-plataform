-- Amplía el catálogo de instrumentos de rehabilitación.
-- Solo datos, sin DDL. Idempotente.
--
-- Todos los instrumentos nuevos son 'registro_externo': el profesional aplica el
-- protocolo original y registra puntaje/clasificación. No se copian ítems ni
-- puntos de corte (derechos de autor y validación clínica pendiente).

BEGIN;

INSERT INTO instrumentos_valoracion (codigo, nombre, descripcion, especialidades, tipo_renderer, orden)
SELECT v.codigo, v.nombre,
       'Registro de resultado. Aplicar según el protocolo original del instrumento.',
       v.especialidades, 'registro_externo', v.orden
FROM (VALUES
  -- Kinesiología / Fisiatría
  ('berg',          'Escala de Equilibrio de Berg (registro de resultado)',            ARRAY['Kinesiología','Fisiatría'], 300),
  ('tinetti',       'Tinetti — marcha y equilibrio (registro de resultado)',           ARRAY['Kinesiología','Fisiatría'], 310),
  ('oswestry',      'Índice de Discapacidad de Oswestry (registro de resultado)',      ARRAY['Kinesiología','Fisiatría'], 320),
  ('roland_morris', 'Cuestionario de Roland-Morris (registro de resultado)',           ARRAY['Kinesiología'], 330),
  ('ndi',           'Neck Disability Index (registro de resultado)',                   ARRAY['Kinesiología'], 340),
  ('quickdash',     'QuickDASH — extremidad superior (registro de resultado)',         ARRAY['Kinesiología','Fisiatría','Terapia Ocupacional'], 350),
  ('lysholm',       'Escala de Lysholm — rodilla (registro de resultado)',             ARRAY['Kinesiología'], 360),
  -- Fonoaudiología
  ('eat10',         'EAT-10 — tamizaje de disfagia (registro de resultado)',           ARRAY['Fonoaudiología'], 370),
  ('fois',          'FOIS — escala funcional de ingesta oral (registro de resultado)', ARRAY['Fonoaudiología'], 380),
  ('pas',           'PAS — penetración y aspiración (registro de resultado)',          ARRAY['Fonoaudiología'], 390),
  ('vhi10',         'VHI-10 — índice de incapacidad vocal (registro de resultado)',    ARRAY['Fonoaudiología'], 400),
  ('tecal',         'TECAL — comprensión auditiva del lenguaje (registro de resultado)', ARRAY['Fonoaudiología'], 410),
  ('stsg',          'STSG — screening de gramática (registro de resultado)',           ARRAY['Fonoaudiología'], 420),
  -- Terapia Ocupacional y transversales
  ('fim',           'FIM / MIF — independencia funcional (registro de resultado)',     ARRAY['Terapia Ocupacional','Kinesiología','Fisiatría'], 430),
  ('katz',          'Índice de Katz (registro de resultado)',                          ARRAY['Terapia Ocupacional','Enfermería','Medicina General'], 440),
  ('copm',          'COPM — desempeño ocupacional (registro de resultado)',            ARRAY['Terapia Ocupacional'], 450),
  ('moca',          'MoCA — evaluación cognitiva (registro de resultado)',             ARRAY['Terapia Ocupacional','Fonoaudiología','Medicina General','Medicina Familiar'], 460),
  ('nine_hole_peg', 'Nine Hole Peg Test (registro de resultado)',                      ARRAY['Terapia Ocupacional'], 470),
  -- Psicología
  ('wais4',         'WAIS-IV (registro de resultado)',                                 ARRAY['Psicología'], 480)
) AS v(codigo, nombre, especialidades, orden)
ON CONFLICT (codigo) DO NOTHING;

-- Instrumentos existentes: asignar a especialidades que los usan.
UPDATE instrumentos_valoracion AS i
SET especialidades = i.especialidades || v.especialidad,
    updated_at = now()
FROM (VALUES
  ('barthel', 'Terapia Ocupacional'),
  ('lawton',  'Terapia Ocupacional'),
  ('ados2',   'Terapia Ocupacional'),
  ('adir',    'Fonoaudiología'),
  ('eva',     'Neurología Infantil'),
  ('glasgow', 'Neurología Infantil')
) AS v(codigo, especialidad)
WHERE i.codigo = v.codigo
  AND NOT (v.especialidad = ANY (i.especialidades));

-- Un UPDATE ... FROM aplica una sola fila por instrumento destino: adir necesita dos.
UPDATE instrumentos_valoracion
SET especialidades = especialidades || 'Terapia Ocupacional'::text,
    updated_at = now()
WHERE codigo = 'adir'
  AND NOT ('Terapia Ocupacional' = ANY (especialidades));

COMMIT;
