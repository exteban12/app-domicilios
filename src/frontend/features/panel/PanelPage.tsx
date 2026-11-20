"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Cliente, Domicilio, EstadoDomicilio, Turno } from "@/shared/types";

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

  const siguiente = useMemo(() => (turno ? turno.ultimoNumero + 1 : 1), [turno]);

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
                <textarea value={nota} onChange={e => setNota(e.target.value)} placeholder="Nota del pedido (opcional, según WhatsApp)" className="w-full rounded-md bg-black border border-border px-3 py-2 text-sm" rows={2} />
                <button disabled={loading || !turno} onClick={registrarDomicilio} className="w-full bg-accent text-black font-semibold py-2 rounded-md hover:bg-accentDark disabled:opacity-50">Registrar y confirmar domicilio (asigna número)</button>
                {!turno && <div className="text-xs text-amber-400">Abre un turno para confirmar o registrar domicilios.</div>}
              </div>
            )}
          </div>
        </section>

        <section className="bg-panel border border-border rounded-xl p-4">
          <h2 className="font-semibold text-accent mb-3">Solicitudes pendientes {pendientes.length ? `(${pendientes.length})` : ""}</h2>
          <div className="overflow-auto">
            <table className="w-full text-sm">
              <thead className="text-neutral-400 border-b border-border">
                <tr><th className="text-left p-2">Hora</th><th className="text-left p-2">Cliente</th><th className="text-left p-2">Dirección</th><th className="text-left p-2">Acciones</th></tr>
              </thead>
              <tbody>
                {pendientes.map(d => (
                  <tr key={d.id} className="border-b border-border/50">
                    <td className="p-2 text-neutral-400">{d.creadoEn ? new Date(d.creadoEn).toLocaleString() : "-"}</td>
                    <td className="p-2">{d.cliente.nombre}<div className="text-xs text-neutral-400">{d.cliente.telefono}</div></td>
                    <td className="p-2 text-neutral-300">{d.cliente.direccion}<div className="text-xs text-neutral-500">{d.cliente.indicaciones}</div></td>
                    <td className="p-2 space-x-2 whitespace-nowrap">
                      <button disabled={!turno} onClick={() => marcar(d.id, 'confirmado')} className="bg-accent text-black font-semibold px-2 py-1 rounded disabled:opacity-50">Confirmar</button>
                      <button onClick={() => marcar(d.id, 'cancelado')} className="bg-red-700 text-white px-2 py-1 rounded">Rechazar</button>
                    </td>
                  </tr>
                ))}
                {pendientes.length === 0 && <tr><td colSpan={4} className="p-4 text-center text-neutral-500">No hay solicitudes pendientes.</td></tr>}
              </tbody>
            </table>
          </div>
          {!turno && pendientes.length > 0 && <div className="text-xs text-amber-400 mt-2">Abre un turno para poder confirmar y enumerar las solicitudes.</div>}
        </section>

        <section className="bg-panel border border-border rounded-xl p-4">
          <h2 className="font-semibold text-accent mb-3">Domicilios del turno {turno ? `(abierto)` : "(sin turno abierto)"}</h2>
          <div className="overflow-auto">
            <table className="w-full text-sm">
              <thead className="text-neutral-400 border-b border-border">
                <tr><th className="text-left p-2">#</th><th className="text-left p-2">Cliente</th><th className="text-left p-2">Dirección</th><th className="text-left p-2">Nota</th><th className="text-left p-2">Estado</th><th className="text-left p-2">Acciones</th></tr>
              </thead>
              <tbody>
                {domicilios.map(d => (
                  <tr key={d.id} className="border-b border-border/50">
                    <td className="p-2 font-bold text-accent">{d.numeroTurno ?? "-"}</td>
                    <td className="p-2">{d.cliente.nombre}<div className="text-xs text-neutral-400">{d.cliente.telefono}</div></td>
                    <td className="p-2 text-neutral-300">{d.cliente.direccion}<div className="text-xs text-neutral-500">{d.cliente.indicaciones}</div></td>
                    <td className="p-2 text-neutral-300">{d.notaPedido || "-"}</td>
                    <td className="p-2">
                      <span className={`px-2 py-1 rounded text-xs ${d.estado === 'entregado' ? 'bg-green-600/30 text-green-300' : d.estado === 'cancelado' ? 'bg-red-600/30 text-red-300' : 'bg-yellow-600/30 text-yellow-200'}`}>{d.estado}</span>
                    </td>
                    <td className="p-2 space-x-2 whitespace-nowrap">
                      {d.estado === 'confirmado' && <button onClick={() => marcar(d.id, 'entregado')} className="bg-green-600 text-white px-2 py-1 rounded">Entregado</button>}
                      {d.estado === 'confirmado' && <button onClick={() => marcar(d.id, 'cancelado')} className="bg-red-700 text-white px-2 py-1 rounded">Cancelar</button>}
                    </td>
                  </tr>
                ))}
                {domicilios.length === 0 && <tr><td colSpan={6} className="p-4 text-center text-neutral-500">No hay domicilios confirmados en este turno.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
