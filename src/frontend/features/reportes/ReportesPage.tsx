"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Dia = { fecha: string; total: number };
type TurnoRep = { turnoId: number; nombre?: string | null; inicioEn: string; total: number };
type ReporteData = {
  totals: { entregados: number; confirmadosPendientes: number; cancelados: number };
  dias: Dia[];
  porTurno: TurnoRep[];
};

export default function ReportesPage() {
  const router = useRouter();
  const [period, setPeriod] = useState("today");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [data, setData] = useState<ReporteData | null>(null);
  const [loading, setLoading] = useState(false);

  async function load(p = period, f = from, t = to) {
    setLoading(true);
    const params = new URLSearchParams();
    if (f && t) { params.set("from", f); params.set("to", t); } else { params.set("period", p); }
    const r = await fetch(`/api/reportes?${params.toString()}`);
    if (r.status === 401) { router.push("/panel/login"); return; }
    const d = await r.json();
    setData(d);
    setLoading(false);
  }

  useEffect(() => { load("today", "", ""); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <main className="min-h-screen p-4 md:p-6">
      <div className="max-w-5xl mx-auto space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-3 bg-panel border border-border rounded-xl p-4">
          <div>
            <h1 className="text-2xl font-bold text-accent">Reportes</h1>
            <p className="text-sm text-neutral-400">Domicilios salidos = marcados como entregados</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Link href="/panel" className="border border-accent text-accent px-3 py-2 rounded-md hover:bg-accent hover:text-black">Panel</Link>
            <Link href="/panel/clientes" className="border border-border px-3 py-2 rounded-md hover:border-accent">Clientes</Link>
          </div>
        </header>

        <section className="bg-panel border border-border rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap gap-2">
            <button onClick={() => { setPeriod("today"); setFrom(""); setTo(""); load("today","",""); }} className={`px-3 py-2 rounded-md border ${period==="today" && !from?"border-accent text-accent":"border-border"}`}>Hoy</button>
            <button onClick={() => { setPeriod("week"); setFrom(""); setTo(""); load("week","",""); }} className={`px-3 py-2 rounded-md border ${period==="week" && !from?"border-accent text-accent":"border-border"}`}>Últimos 7 días</button>
            <button onClick={() => { setPeriod("month"); setFrom(""); setTo(""); load("month","",""); }} className={`px-3 py-2 rounded-md border ${period==="month" && !from?"border-accent text-accent":"border-border"}`}>Este mes</button>
          </div>
          <div className="flex flex-wrap gap-2 items-end">
            <div>
              <label className="block text-xs text-neutral-400 mb-1">Desde</label>
              <input type="date" value={from} onChange={e=>setFrom(e.target.value)} className="bg-black border border-border rounded px-3 py-2" />
            </div>
            <div>
              <label className="block text-xs text-neutral-400 mb-1">Hasta</label>
              <input type="date" value={to} onChange={e=>setTo(e.target.value)} className="bg-black border border-border rounded px-3 py-2" />
            </div>
            <button onClick={() => load("custom", from, to)} disabled={!from || !to} className="bg-accent text-black font-semibold px-4 py-2 rounded-md disabled:opacity-50">Consultar rango</button>
          </div>
        </section>

        {loading && <div className="text-neutral-400">Cargando...</div>}
        {data && (
          <>
            <section className="grid sm:grid-cols-3 gap-4">
              <div className="bg-panel border border-border rounded-xl p-4">
                <div className="text-sm text-neutral-400">Entregados (salidos)</div>
                <div className="text-4xl font-bold text-accent">{data.totals?.entregados ?? 0}</div>
              </div>
              <div className="bg-panel border border-border rounded-xl p-4">
                <div className="text-sm text-neutral-400">Confirmados pendientes</div>
                <div className="text-4xl font-bold text-yellow-200">{data.totals?.confirmadosPendientes ?? 0}</div>
              </div>
              <div className="bg-panel border border-border rounded-xl p-4">
                <div className="text-sm text-neutral-400">Cancelados</div>
                <div className="text-4xl font-bold text-red-300">{data.totals?.cancelados ?? 0}</div>
              </div>
            </section>

            <section className="grid md:grid-cols-2 gap-4">
              <div className="bg-panel border border-border rounded-xl p-4">
                <h2 className="font-semibold text-accent mb-2">Por día (entregados)</h2>
                <div className="space-y-2">
                  {(data.dias || []).map((d: Dia) => (
                    <div key={d.fecha} className="flex justify-between border-b border-border/50 pb-1"><span>{d.fecha}</span><span className="text-accent font-semibold">{d.total}</span></div>
                  ))}
                  {(!data.dias || data.dias.length === 0) && <div className="text-neutral-500 text-sm">Sin entregas en este periodo.</div>}
                </div>
              </div>
              <div className="bg-panel border border-border rounded-xl p-4">
                <h2 className="font-semibold text-accent mb-2">Por turno (entregados)</h2>
                <div className="space-y-2">
                  {(data.porTurno || []).map((t: TurnoRep) => (
                    <div key={t.turnoId} className="flex justify-between border-b border-border/50 pb-1">
                      <span>Turno #{t.turnoId} <span className="text-xs text-neutral-500">{new Date(t.inicioEn).toLocaleString()}</span></span>
                      <span className="text-accent font-semibold">{t.total}</span>
                    </div>
                  ))}
                  {(!data.porTurno || data.porTurno.length === 0) && <div className="text-neutral-500 text-sm">Sin datos por turno.</div>}
                </div>
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
