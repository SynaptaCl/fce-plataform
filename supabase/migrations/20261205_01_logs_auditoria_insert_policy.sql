-- ============================================================================
-- Migration: 20261205_01_logs_auditoria_insert_policy
--
-- logs_auditoria tenía RLS sin policy de INSERT para authenticated: todo
-- logAudit() con cliente de usuario fallaba con 42501, en silencio.
-- Además cierra EXECUTE de anon sobre adjunto_objeto_eliminable (ADJ-1).
--
-- Conocido, sin resolver aquí: cancelar_cita (SECURITY INVOKER, synapta) inserta
-- sin actor_id; llamada por authenticated seguirá siendo rechazada.
--
-- APLICADA 2026-12-05 en vigyhfpwyxihrjiygfsa con aprobación humana.
--   No re-ejecutar.
-- Rollback:
--   DROP POLICY logs_auditoria_insert_by_clinica ON public.logs_auditoria;
-- ============================================================================

CREATE POLICY logs_auditoria_insert_by_clinica
ON public.logs_auditoria
FOR INSERT TO authenticated
WITH CHECK (
  actor_id = (SELECT auth.uid())
  AND id_clinica IN (SELECT get_clinica_ids_for_user((SELECT auth.uid())))
);

REVOKE EXECUTE ON FUNCTION public.adjunto_objeto_eliminable(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.adjunto_objeto_eliminable(text) TO authenticated;
