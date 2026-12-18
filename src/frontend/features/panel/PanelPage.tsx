"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Cliente, Domicilio, EstadoDomicilio, Turno } from "@/shared/types";
import { calcularCostoDomicilio } from "@/shared/domicilio-tarifas";
import { formatCOP } from "@/shared/menu";

function PedidoDetalle({ domicilio }: { domicilio: Domicilio }) {
  const items = domicilio.items ?? [];
  const costoDomicilio = domicilio.costoDomicilio ?? 0;
  const total = domicilio.total ?? 0;
  const subtotalProductos = Math.max(0, total - costoDomicilio);
  return (
    <div className="text-sm space-y-1.5">
      {items.length === 0 ? (
        <div className="text-xs text-neutral-500">Sin detalle de productos (registro manual).</div>
      ) : (
        <ul className="space-y-1.5">
          {items.map((item, index) => (
            <li key={item.id ?? index} className="flex gap-2">
              <span className="text-accent font-bold">{item.cantidad}×</span>
              <span className="flex-1">
                <span className="font-medium text-neutral-100">{item.nombre}</span>
                {item.guarniciones && (
                  <span className="block text-[11px] text-neutral-400">
                    Guarniciones: {item.guarniciones}
                  </span>
                )}
                {item.notas && (
                  <span className="block text-[11px] text-amber-300">Nota: {item.notas}</span>
                )}
              </span>
              <span className="text-xs text-neutral-300 whitespace-nowrap">
                {item.precio > 0 ? formatCOP(item.precio * item.cantidad) : "Por confirmar"}
              </span>
            </li>
          ))}
        </ul>
      )}
      {domicilio.especificaciones && (
        <div className="text-xs text-amber-300 whitespace-pre-wrap">
          Especificaciones: {domicilio.especificaciones}
        </div>
      )}
      {costoDomicilio > 0 && (
        <div className="space-y-0.5 border-t border-border/60 pt-2 text-xs">
          {items.length > 0 && (
            <div className="flex justify-between gap-2 text-neutral-400">
              <span>Subtotal productos</span>
              <span className="text-neutral-300">{formatCOP(subtotalProductos)}</span>
            </div>
          )}
          <div className="flex justify-between gap-2 text-neutral-400">
            <span>Domicilio ({domicilio.barrioEntrega ?? "zona por confirmar"})</span>
            <span className="text-neutral-300">{formatCOP(costoDomicilio)}</span>
          </div>
          <div className="flex justify-between gap-2 font-semibold text-accent">
            <span>Total</span>
            <span>{formatCOP(total)}</span>
          </div>
        </div>
      )}
      {(domicilio.direccionEntrega || domicilio.indicacionesEntrega) && (
        <div className="text-[11px] text-neutral-400">
          Entrega: {domicilio.direccionEntrega ?? domicilio.cliente.direccion}
          {domicilio.indicacionesEntrega ? ` — ${domicilio.indicacionesEntrega}` : ""}
        </div>
      )}
    </div>
  );
}

function EstadoBadge({ estado }: { estado: EstadoDomicilio }) {
  const clase =
    estado === "entregado"
      ? "bg-green-600/30 text-green-300"
      : estado === "cancelado"
        ? "bg-red-600/30 text-red-300"
        : "bg-yellow-600/30 text-yellow-200";
  return <span className={`px-2 py-1 rounded text-xs ${clase}`}>{estado}</span>;
}

export default function PanelPage() {
  const router = useRouter();
  const refreshing = useRef(false);
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [turno, setTurno] = useState<Turno | null>(null);
  const [domicilios, setDomicilios] = useState<Domicilio[]>([]);
  const [pendientes, setPendientes] = useState<Domicilio[]>([]);
  const [q, setQ] = useState("");
  const [resultados, setResultados] = useState<Cliente[]>([]);
  const [clienteSel, setClienteSel] = useState<Cliente | null>(null);
  const [nota, setNota] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [imprimiendoId, setImprimiendoId] = useState<number | null>(null);

  async function loadAuth() {
    const r = await fetch("/api/auth/me");
    const d = await r.json();
    setAuthed(d.authed);
    if (!d.authed) router.push("/panel/login");
  }
  async function loadTurno() {
    const r = await fetch("/api/turnos");
    if (r.status === 401) { router.push("/panel/login"); return; }
    const d = await r.json();
    setTurno(d.abierto || null);
    if (d.abierto) await loadDomicilios(d.abierto.id);
    else setDomicilios([]);
  }
  async function loadDomicilios(turnoId: number) {
    const r = await fetch(`/api/domicilios?turnoId=${turnoId}`);
    if (r.status === 401) { router.push("/panel/login"); return; }
    const d = await r.json();
    setDomicilios(d.domicilios || []);
  }
  async function loadPendientes() {
    const r = await fetch(`/api/domicilios?pendientes=1`);
    if (r.status === 401) { router.push("/panel/login"); return; }
    const d = await r.json();
    setPendientes(d.domicilios || []);
  }
  async function refreshAll() {
    // Evita que el polling de 5 s se solape con una carga lenta o con una
    // acción del usuario y lleguen respuestas viejas fuera de orden.
    if (refreshing.current) return;
    refreshing.current = true;
    try {
      await loadTurno();
      await loadPendientes();
    } finally {
      refreshing.current = false;
    }
  }
  useEffect(() => {
    let active = true;
    let interval: ReturnType<typeof setInterval> | null = null;

    async function init() {
      await loadAuth();
      if (!active) return;
      await refreshAll();
      if (!active) return;
      interval = setInterval(() => {
        // No refrescar con la pestaña en segundo plano (ahorra peticiones).
        if (document.visibilityState === "visible") refreshAll();
      }, 5000);
    }

    init();
    return () => {
      active = false;
      if (interval) clearInterval(interval);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function abrirTurno() {
    setMsg(null);
    const r = await fetch("/api/turnos", { method: "POST" });
    const d = await r.json();
    if (d.turno) { setTurno(d.turno); await loadDomicilios(d.turno.id); }
  }
  async function cerrarTurno() {
    if (!turno) return;
    await fetch(`/api/turnos/${turno.id}/cerrar`, { method: "POST" });
    setTurno(null); setDomicilios([]);
  }
  async function buscar() {
    if (!q.trim()) { setResultados([]); return; }
    const r = await fetch(`/api/clientes?q=${encodeURIComponent(q.trim())}`);
    const d = await r.json();
    setResultados(d.clientes || []);
  }
  async function registrarDomicilio() {
    if (!clienteSel) return setMsg("Selecciona un cliente");
    if (!turno) return setMsg("No hay turno abierto. Abre un turno primero.");
    setLoading(true); setMsg(null);
    const r = await fetch("/api/domicilios", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ clienteId: clienteSel.id, turnoId: turno.id, notaPedido: nota }) });
    const d = await r.json();
    setLoading(false);
    if (!r.ok) return setMsg(d.error || "Error");
    setNota("");
    await refreshAll();
    setMsg(`Domicilio #${d.domicilio.numeroTurno} registrado y confirmado`);
  }
  async function marcar(id: number, estado: EstadoDomicilio) {
    setMsg(null);
    const r = await fetch(`/api/domicilios/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ estado }) });
    const d = await r.json();
    if (!r.ok) { setMsg(d.error || "Error"); return; }
    await refreshAll();
    if (estado === "confirmado" && d.domicilio?.numeroTurno != null) setMsg(`Solicitud confirmada como domicilio #${d.domicilio.numeroTurno}`);
    if (estado === "cancelado") setMsg("Solicitud rechazada/cancelada");
  }
  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/panel/login");
  }

  async function imprimir(d: Domicilio) {
    setMsg(null);
    setImprimiendoId(d.id);

    // Se abre la ventana dentro del clic para que el navegador no la bloquee.
    const ventana = window.open("", "recibo-mordida", "width=420,height=640");
    if (ventana) {
      ventana.document.write(
        "<p style=\"font-family:monospace;padding:16px\">Generando recibo...</p>",
      );
    }

    try {
      const res = await fetch(`/api/domicilios/${d.id}/imprimir`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        ventana?.close();
        setMsg(data.error || "No se pudo generar el recibo.");
        return;
      }

      if (data.enviado) {
        ventana?.close();
        setMsg(`Recibo enviado a la impresora (${data.nombreNegocio || "POS"}).`);
        return;
      }

      const html = typeof data.html === "string" ? data.html : "";
      if (!html) {
        ventana?.close();
        setMsg("No se pudo generar el recibo.");
        return;
      }
      if (ventana) {
        ventana.document.open();
        ventana.document.write(html);
        ventana.document.close();
        if (data.motivo === "NO_CONFIGURADA") {
          setMsg(
            "La impresora POS no está configurada. Se abrió el recibo para imprimir desde el navegador.",
          );
        } else {
          setMsg(
            `${data.error || "No se pudo imprimir en la POS."} Se abrió el recibo para imprimir desde el navegador.`,
          );
        }
      } else {
        setMsg("El navegador bloqueó la ventana del recibo. Permite las ventanas emergentes.");
      }
    } catch {
      ventana?.close();
      setMsg("No se pudo generar el recibo. Intenta de nuevo.");
    } finally {
      setImprimiendoId(null);
    }
  }

  const siguiente = useMemo(() => (turno ? turno.ultimoNumero + 1 : 1), [turno]);
  const costoClienteSel = useMemo(
    () =>
      clienteSel
        ? calcularCostoDomicilio({
            direccion: clienteSel.direccion,
            indicaciones: clienteSel.indicaciones,
          })
        : null,
    [clienteSel],
  );

  if (authed === null) return <main className="p-6">Cargando...</main>;
  if (!authed) return null;

  return (
    <main className="min-h-screen p-4 md:p-6">
      <div className="max-w-6xl mx-auto space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-3 bg-panel border border-border rounded-xl p-4">
          <div>
            <h1 className="text-2xl font-bold text-accent">Panel de domicilios</h1>
            <p className="text-sm text-neutral-400">Servicio desde las 6:00 p. m. · Numeración desde 1 por turno · Conteo de salidos: entregados</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Link href="/panel/clientes" className="border border-accent text-accent px-3 py-2 rounded-md hover:bg-accent hover:text-black">Clientes</Link>
            <Link href="/panel/reportes" className="border border-accent text-accent px-3 py-2 rounded-md hover:bg-accent hover:text-black">Reportes</Link>
            <Link href="/panel/impresora" className="border border-accent text-accent px-3 py-2 rounded-md hover:bg-accent hover:text-black">Impresora</Link>
            <button onClick={logout} className="border border-border px-3 py-2 rounded-md hover:border-red-400">Salir</button>
          </div>
        </header>

        {msg && <div className="bg-panel border border-accent/40 text-accent rounded-md px-4 py-2 text-sm">{msg}</div>}

        <section className="grid md:grid-cols-3 gap-4">
          <div className="bg-panel border border-border rounded-xl p-4 space-y-3">
            <h2 className="font-semibold text-accent">Turno</h2>
            {turno ? (
              <>
                <div className="text-sm text-neutral-300">Estado: <span className="text-green-400">Abierto</span></div>
                <div className="text-sm">Inicio: {new Date(turno.inicioEn).toLocaleString()}</div>
                <div className="text-4xl font-bold text-accent">#{turno.ultimoNumero > 0 ? turno.ultimoNumero : "-"}</div>
                <div className="text-xs text-neutral-400">Último número asignado · próximo: {siguiente}</div>
                <button onClick={cerrarTurno} className="w-full border border-red-500 text-red-400 py-2 rounded-md hover:bg-red-500 hover:text-white">Cerrar turno</button>
              </>
            ) : (
              <>
                <div className="text-sm text-neutral-400">No hay turno abierto. Al abrir, la numeración inicia en 1.</div>
                <button onClick={abrirTurno} className="w-full bg-accent text-black font-semibold py-2 rounded-md hover:bg-accentDark">Abrir turno</button>
              </>
            )}
          </div>

          <div className="bg-panel border border-border rounded-xl p-4 space-y-3 md:col-span-2">
            <h2 className="font-semibold text-accent">Buscar cliente (teléfono o nombre)</h2>
            <div className="flex gap-2">
              <input value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === 'Enter' && buscar()} className="flex-1 rounded-md bg-black border border-border px-3 py-2 focus:outline-none focus:border-accent" placeholder="Ej: 300123... o Juan" />
              <button onClick={buscar} className="bg-accent text-black font-semibold px-4 py-2 rounded-md">Buscar</button>
            </div>
            <div className="max-h-40 overflow-auto space-y-2">
              {resultados.map(c => (
                <button key={c.id} onClick={() => setClienteSel(c)} className={`w-full text-left p-2 rounded border ${clienteSel?.id === c.id ? "border-accent bg-black" : "border-border hover:border-accent"}`}>
                  <div className="font-medium">{c.nombre} <span className="text-neutral-400">· {c.telefono}</span></div>
                  <div className="text-xs text-neutral-400">{c.direccion}{c.indicaciones ? ` — ${c.indicaciones}` : ""}</div>
                </button>
              ))}
              {resultados.length === 0 && <div className="text-sm text-neutral-500">Sin resultados. Los clientes se registran desde el enlace público.</div>}
            </div>
            {clienteSel && (
              <div className="border-t border-border pt-3 space-y-2">
                <div className="text-sm"><span className="text-accent">Seleccionado:</span> {clienteSel.nombre} ({clienteSel.telefono})</div>
                <div className="text-xs text-neutral-400">{clienteSel.direccion} {clienteSel.indicaciones ? `· ${clienteSel.indicaciones}` : ""}</div>
                {costoClienteSel && (
                  <div className="text-xs text-neutral-300">
                    Domicilio detectado:{" "}
                    <span className="font-semibold text-accent">
                      {costoClienteSel.barrio ?? "zona por confirmar"}
                    </span>{" "}
                    · {formatCOP(costoClienteSel.tarifa)}
                    {costoClienteSel.nocturna ? " (nocturno)" : ""}
                  </div>
                )}
                <textarea value={nota} onChange={e => setNota(e.target.value)} placeholder="Nota del pedido (opcional, registro manual)" className="w-full rounded-md bg-black border border-border px-3 py-2 text-sm" rows={2} />
                <button disabled={loading || !turno} onClick={registrarDomicilio} className="w-full bg-accent text-black font-semibold py-2 rounded-md hover:bg-accentDark disabled:opacity-50">Registrar y confirmar domicilio (asigna número)</button>
                {!turno && <div className="text-xs text-amber-400">Abre un turno para confirmar o registrar domicilios.</div>}
              </div>
            )}
          </div>
        </section>

        <section className="bg-panel border border-border rounded-xl p-4">
          <h2 className="font-semibold text-accent mb-3">Solicitudes pendientes {pendientes.length ? `(${pendientes.length})` : ""}</h2>
          {pendientes.length === 0 ? (
            <p className="p-4 text-center text-neutral-500 text-sm">No hay solicitudes pendientes.</p>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {pendientes.map(d => (
                <div key={d.id} className="border border-border rounded-lg p-3 space-y-2 bg-black/20">
                  <div className="flex items-center justify-between gap-2 text-xs text-neutral-400">
                    <span>{d.creadoEn ? new Date(d.creadoEn).toLocaleString() : "-"}</span>
                    {(d.total ?? 0) > 0 && <span className="text-accent font-bold">{formatCOP(d.total ?? 0)}</span>}
                  </div>
                  <div className="font-medium">
                    {d.cliente.nombre}
                    <span className="text-neutral-400 text-sm"> · {d.cliente.telefono}</span>
                  </div>
                  <div className="text-xs text-neutral-400">
                    {d.direccionEntrega ?? d.cliente.direccion}
                    {(d.indicacionesEntrega ?? d.cliente.indicaciones) ? ` — ${d.indicacionesEntrega ?? d.cliente.indicaciones}` : ""}
                  </div>
                  <PedidoDetalle domicilio={d} />
                  <div className="space-y-2 pt-1">
                    <div className="flex gap-2">
                      <button disabled={!turno} onClick={() => marcar(d.id, 'confirmado')} className="flex-1 bg-accent text-black font-semibold px-2 py-1.5 rounded disabled:opacity-50">Aceptar</button>
                      <button onClick={() => marcar(d.id, 'cancelado')} className="flex-1 bg-red-700 text-white px-2 py-1.5 rounded">Rechazar</button>
                    </div>
                    <button
                      onClick={() => imprimir(d)}
                      disabled={imprimiendoId === d.id}
                      className="w-full border border-accent text-accent px-2 py-1.5 rounded text-sm hover:bg-accent hover:text-black disabled:opacity-50"
                    >
                      {imprimiendoId === d.id ? "Generando recibo..." : "🖨 Imprimir recibo"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          {!turno && pendientes.length > 0 && <div className="text-xs text-amber-400 mt-2">Abre un turno para poder aceptar y enumerar las solicitudes.</div>}
        </section>

        <section className="bg-panel border border-border rounded-xl p-4">
          <h2 className="font-semibold text-accent mb-3">Domicilios del turno {turno ? `(abierto)` : "(sin turno abierto)"}</h2>
          {domicilios.length === 0 ? (
            <p className="p-4 text-center text-neutral-500 text-sm">No hay domicilios confirmados en este turno.</p>
          ) : (
            <div className="space-y-2">
              {domicilios.map(d => (
                <div key={d.id} className="border border-border rounded-lg p-3 grid gap-3 md:grid-cols-[auto_1fr_auto] items-start">
                  <div className="text-3xl font-black text-accent leading-none">#{d.numeroTurno ?? "-"}</div>
                  <div className="space-y-1">
                    <div className="font-medium">
                      {d.cliente.nombre}
                      <span className="text-neutral-400 text-sm"> · {d.cliente.telefono}</span>
                    </div>
                    <div className="text-xs text-neutral-400">
                      {d.direccionEntrega ?? d.cliente.direccion}
                      {(d.indicacionesEntrega ?? d.cliente.indicaciones) ? ` — ${d.indicacionesEntrega ?? d.cliente.indicaciones}` : ""}
                    </div>
                    {d.notaPedido && <div className="text-xs text-neutral-300">Nota: {d.notaPedido}</div>}
                    <PedidoDetalle domicilio={d} />
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <EstadoBadge estado={d.estado} />
                    {(d.total ?? 0) > 0 && <span className="text-sm text-accent font-bold">{formatCOP(d.total ?? 0)}</span>}
                    <div className="flex gap-2 whitespace-nowrap">
                      {d.estado === 'confirmado' && <button onClick={() => marcar(d.id, 'entregado')} className="bg-green-600 text-white px-2 py-1 rounded text-sm">Entregado</button>}
                      {d.estado === 'confirmado' && <button onClick={() => marcar(d.id, 'cancelado')} className="bg-red-700 text-white px-2 py-1 rounded text-sm">Cancelar</button>}
                      <button
                        onClick={() => imprimir(d)}
                        disabled={imprimiendoId === d.id}
                        className="border border-accent text-accent px-2 py-1 rounded text-sm hover:bg-accent hover:text-black disabled:opacity-50"
                      >
                        {imprimiendoId === d.id ? "..." : "🖨 Imprimir"}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
