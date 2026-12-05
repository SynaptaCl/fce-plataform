/**
 * test-audit-log.ts
 * logAudit() nunca lanza, pero un INSERT rechazado debe quedar registrado.
 * supabase-js no lanza ante errores de DB: devuelve { error }.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import { logAudit } from "../src/lib/audit";

const salida: string[] = [];
const original = { log: console.log, warn: console.warn, error: console.error };
const capturar = (...args: unknown[]) => {
  salida.push(args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" "));
};

function clienteFalso(resultado: () => Promise<{ error: unknown }>) {
  return { from: () => ({ insert: resultado }) } as unknown as SupabaseClient;
}

async function registrar(supabase: SupabaseClient): Promise<{ lanzo: boolean; texto: string }> {
  salida.length = 0;
  Object.assign(console, { log: capturar, warn: capturar, error: capturar });
  let lanzo = false;
  try {
    await logAudit({
      supabase,
      actorId: "11111111-1111-4111-8111-111111111111",
      accion: "accion_de_prueba",
      tipoEvento: "create",
      tablaAfectada: "pacientes",
      idClinica: "22222222-2222-4222-8222-222222222222",
    });
  } catch {
    lanzo = true;
  } finally {
    Object.assign(console, original);
  }
  return { lanzo, texto: salida.join("\n") };
}

async function main() {
  let fallos = 0;
  const check = (ok: boolean, msg: string) => {
    console.log(`  ${ok ? "✓" : "✗"} ${msg}`);
    if (!ok) fallos++;
  };

  const rechazado = await registrar(
    clienteFalso(async () => ({
      error: { code: "42501", message: "new row violates row-level security policy" },
    }))
  );
  check(!rechazado.lanzo, "INSERT rechazado no lanza");
  check(rechazado.texto.includes("audit_log_failed"), "INSERT rechazado queda registrado");
  check(rechazado.texto.includes("42501"), "el registro incluye el código de error");

  const caido = await registrar(
    clienteFalso(async () => {
      throw new Error("fetch failed");
    })
  );
  check(!caido.lanzo, "excepción de red no lanza");
  check(caido.texto.includes("audit_log_failed"), "excepción de red queda registrada");

  const correcto = await registrar(clienteFalso(async () => ({ error: null })));
  check(correcto.texto === "", "INSERT correcto no genera ruido");

  process.exit(fallos === 0 ? 0 : 1);
}

main();
