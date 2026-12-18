import { NextResponse } from "next/server";
import { isAuthed } from "@/backend/modules/auth/auth.service";
import { probarImpresora } from "@/backend/modules/impresion/impresion.service";

export async function POST() {
  if (!(await isAuthed())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const resultado = await probarImpresora();
  if (resultado.enviado) {
    return NextResponse.json({
      ok: true,
      enviado: true,
      mensaje: `Prueba enviada a ${resultado.config.host}:${resultado.config.puerto}.`,
    });
  }

  const mensajes: Record<string, string> = {
    NO_CONFIGURADA:
      "La impresora no está habilitada o no tiene IP/host configurado. Completa los datos y guarda primero.",
    TIMEOUT: "La impresora no respondió. Revisa la red y el puerto.",
    ERROR: "No se pudo conectar con la impresora. Revisa la IP y el puerto.",
  };

  return NextResponse.json(
    {
      ok: false,
      enviado: false,
      motivo: resultado.motivo,
      error: resultado.error || mensajes[resultado.motivo] || "No se pudo imprimir la prueba",
    },
    { status: 200 },
  );
}
