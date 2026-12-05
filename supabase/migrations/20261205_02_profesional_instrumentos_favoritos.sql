-- Favoritos de instrumentos por perfil profesional (preferencia, no dato clínico).
-- DDL: requiere aprobación humana antes de aplicar (DB compartida con synapta).

BEGIN;

CREATE TABLE IF NOT EXISTS public.profesional_instrumentos_favoritos (
  id_profesional uuid NOT NULL REFERENCES public.profesionales(id) ON DELETE CASCADE,
  id_instrumento uuid NOT NULL REFERENCES public.instrumentos_valoracion(id) ON DELETE CASCADE,
  id_clinica     uuid NOT NULL REFERENCES public.clinicas(id) ON DELETE CASCADE,
  created_at     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id_profesional, id_instrumento)
);

ALTER TABLE public.profesional_instrumentos_favoritos ENABLE ROW LEVEL SECURITY;

-- Cada usuario ve y gestiona solo los favoritos de sus propios perfiles.
CREATE POLICY favoritos_propios ON public.profesional_instrumentos_favoritos
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.admin_users au
      JOIN public.admin_user_profesionales aup ON aup.id_admin_user = au.id
      WHERE au.auth_id = (SELECT auth.uid())
        AND au.activo = true
        AND au.rol = 'profesional'
        AND au.id_clinica = profesional_instrumentos_favoritos.id_clinica
        AND aup.id_profesional = profesional_instrumentos_favoritos.id_profesional
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.admin_users au
      JOIN public.admin_user_profesionales aup ON aup.id_admin_user = au.id
      JOIN public.profesionales p ON p.id = aup.id_profesional
      WHERE au.auth_id = (SELECT auth.uid())
        AND au.activo = true
        AND au.rol = 'profesional'
        AND au.id_clinica = profesional_instrumentos_favoritos.id_clinica
        AND p.id_clinica = profesional_instrumentos_favoritos.id_clinica
        AND aup.id_profesional = profesional_instrumentos_favoritos.id_profesional
    )
  );

REVOKE ALL ON public.profesional_instrumentos_favoritos FROM anon;
-- Supabase otorga todo por defecto; se revoca para dejar solo lo necesario (sin UPDATE).
REVOKE ALL ON public.profesional_instrumentos_favoritos FROM authenticated;
GRANT SELECT, INSERT, DELETE ON public.profesional_instrumentos_favoritos TO authenticated;

COMMIT;
