"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { calcularCostoDomicilio } from "@/shared/domicilio-tarifas";
import { MENU, formatCOP, type MenuCategoria, type MenuItem } from "@/shared/menu";
import type { Cliente, Domicilio } from "@/shared/types";

type LineaCarrito = {
  key: string;
  id: string;
  nombre: string;
  precio: number;
  cantidad: number;
  notas: string;
};

type Grupo = {
  nombre: string;
  items: MenuItem[];
};

const CART_KEY = "mordida_carrito_v2";

function makeKey(id: string, notas: string) {
  return [id, notas.trim().toLowerCase()].join("::");
}

function contarUnidades(carrito: LineaCarrito[]) {
  return carrito.reduce((sum, linea) => sum + linea.cantidad, 0);
}

function totalCarrito(carrito: LineaCarrito[]) {
  return carrito.reduce((sum, linea) => sum + linea.precio * linea.cantidad, 0);
}

function agrupar(items: MenuItem[]): Grupo[] {
  const grupos: Grupo[] = [];
  for (const item of items) {
    const nombre = item.grupo ?? "";
    let grupo = grupos.find((g) => g.nombre === nombre);
    if (!grupo) {
      grupo = { nombre, items: [] };
      grupos.push(grupo);
    }
    grupo.items.push(item);
  }
  return grupos;
}

const ESTADOS: Record<string, { texto: string; clase: string }> = {
  pendiente: {
    texto: "En revisión",
    clase: "bg-yellow-600/20 text-yellow-200 border-yellow-600/40",
  },
  confirmado: {
    texto: "Aceptado",
    clase: "bg-green-600/20 text-green-300 border-green-600/40",
  },
  entregado: {
    texto: "Entregado",
    clase: "bg-green-700/20 text-green-200 border-green-700/40",
  },
  cancelado: {
    texto: "Rechazado",
    clase: "bg-red-600/20 text-red-300 border-red-600/40",
  },
};

export default function MenuPage() {
  const [cliente, setCliente] = useState<Cliente | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [carrito, setCarrito] = useState<LineaCarrito[]>([]);
  const [carritoListo, setCarritoListo] = useState(false);
  const [especificaciones, setEspecificaciones] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [categoriaAbierta, setCategoriaAbierta] = useState<string | null>(null);
  const [mostrarCarrito, setMostrarCarrito] = useState(false);

  const [pedidoEnviado, setPedidoEnviado] = useState<Domicilio | null>(null);
  const [mostrarPedidos, setMostrarPedidos] = useState(false);
  const [pedidos, setPedidos] = useState<Domicilio[] | null>(null);
  const [cargandoPedidos, setCargandoPedidos] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/cliente/me")
      .then((r) => r.json())
      .then((d) => {
        if (active) setCliente(d.cliente ?? null);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setAuthReady(true);
      });

    try {
      const guardado = localStorage.getItem(CART_KEY);
      if (guardado) {
        const parsed = JSON.parse(guardado) as LineaCarrito[];
        if (Array.isArray(parsed)) setCarrito(parsed);
      }
    } catch {
      // Carrito corrupto: se ignora.
    } finally {
      if (active) setCarritoListo(true);
    }

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!carritoListo) return;
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(carrito));
    } catch {
      // Sin almacenamiento disponible: se mantiene solo en memoria.
    }
  }, [carrito, carritoListo]);

  useEffect(() => {
    if (!mostrarCarrito) return;
    const previo = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previo;
    };
  }, [mostrarCarrito]);

  const unidades = contarUnidades(carrito);
  const total = useMemo(() => totalCarrito(carrito), [carrito]);
  const costoEnvio = cliente
    ? calcularCostoDomicilio({ direccion: cliente.direccion, indicaciones: cliente.indicaciones })
    : null;
  const totalConDomicilio = total + (costoEnvio?.tarifa ?? 0);
  const hayPorConfirmar = carrito.some((linea) => linea.precio === 0);

  function agregar(item: MenuItem) {
    const nueva: LineaCarrito = {
      key: makeKey(item.id, ""),
      id: item.id,
      nombre: item.nombre,
      precio: item.precio,
      cantidad: 1,
      notas: "",
    };
    setCarrito((prev) => {
      const existente = prev.find((linea) => linea.key === nueva.key);
      if (existente) {
        return prev.map((linea) =>
          linea.key === nueva.key
            ? { ...linea, cantidad: Math.min(20, linea.cantidad + 1) }
            : linea,
        );
      }
      return [...prev, nueva];
    });
    setError(null);
  }

  function cambiarCantidad(key: string, delta: number) {
    setCarrito((prev) =>
      prev
        .map((linea) =>
          linea.key === key
            ? { ...linea, cantidad: Math.max(0, Math.min(20, linea.cantidad + delta)) }
            : linea,
        )
        .filter((linea) => linea.cantidad > 0),
    );
  }

  function quitar(key: string) {
    setCarrito((prev) => prev.filter((linea) => linea.key !== key));
  }

  function alternarCategoria(id: string) {
    const abriendo = categoriaAbierta !== id;
    setCategoriaAbierta(abriendo ? id : null);
    if (abriendo) {
      setTimeout(() => {
        document
          .getElementById(`categoria-${id}`)
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 90);
    }
  }

  function cerrarCategoria() {
    setCategoriaAbierta(null);
    document.getElementById("categorias")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function enviarPedido() {
    if (!cliente) {
      setError("Inicia sesión para enviar tu pedido.");
      return;
    }
    if (carrito.length === 0) {
      setError("Agrega al menos un producto.");
      return;
    }
    setEnviando(true);
    setError(null);
    try {
      const res = await fetch("/api/cliente/pedidos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: carrito.map((linea) => ({
            id: linea.id,
            cantidad: linea.cantidad,
            notas: linea.notas.trim() || null,
          })),
          especificaciones: especificaciones.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo enviar el pedido");
      setPedidoEnviado(data.domicilio as Domicilio);
      setCarrito([]);
      setEspecificaciones("");
      setPedidos(null);
      setMostrarCarrito(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo enviar el pedido");
    } finally {
      setEnviando(false);
    }
  }

  async function abrirPedidos() {
    setMostrarPedidos(true);
    if (pedidos) return;
    setCargandoPedidos(true);
    try {
      const res = await fetch("/api/cliente/pedidos");
      const data = await res.json();
      if (res.ok) setPedidos(data.pedidos ?? []);
      else setPedidos([]);
    } catch {
      setPedidos([]);
    } finally {
      setCargandoPedidos(false);
    }
  }

  async function logout() {
    await fetch("/api/cliente/logout", { method: "POST" });
    setCliente(null);
    window.location.href = "/";
  }

  function contenidoCarrito(onClose?: () => void) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-poster text-lg uppercase tracking-wide text-accent">Tu pedido</h2>
          <div className="flex items-center gap-3">
            <span className="text-xs text-neutral-400">{unidades} und.</span>
            {onClose && (
              <button
                onClick={onClose}
                className="rounded-md border border-white/15 px-2 py-1 text-sm text-neutral-300"
              >
                Cerrar ✕
              </button>
            )}
          </div>
        </div>

        {carrito.length === 0 ? (
          <p className="text-sm text-neutral-500">
            Aún no has agregado productos. Toca “+ Agregar” en la carta.
          </p>
        ) : (
          <ul className="max-h-[40vh] space-y-3 overflow-auto pr-1">
            {carrito.map((linea) => (
              <li key={linea.key} className="border-b border-border/60 pb-3">
                <div className="flex justify-between gap-2">
                  <span className="text-sm font-medium">{linea.nombre}</span>
                  <span className="whitespace-nowrap text-sm text-neutral-300">
                    {linea.precio > 0 ? formatCOP(linea.precio * linea.cantidad) : "Por confirmar"}
                  </span>
                </div>
                {linea.notas && (
                  <div className="mt-0.5 text-[11px] text-amber-300/90">Nota: {linea.notas}</div>
                )}
                <div className="mt-2 flex items-center gap-2">
                  <button
                    onClick={() => cambiarCantidad(linea.key, -1)}
                    className="h-7 w-7 rounded border border-border hover:border-accent"
                    aria-label="Quitar una unidad"
                  >
                    −
                  </button>
                  <span className="w-6 text-center text-sm">{linea.cantidad}</span>
                  <button
                    onClick={() => cambiarCantidad(linea.key, 1)}
                    className="h-7 w-7 rounded border border-border hover:border-accent"
                    aria-label="Agregar una unidad"
                  >
                    +
                  </button>
                  <button
                    onClick={() => quitar(linea.key)}
                    className="ml-auto text-xs text-neutral-500 hover:text-red-400"
                  >
                    Quitar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div>
          <label className="mb-1 block text-sm">Especificaciones del pedido (opcional)</label>
          <textarea
            value={especificaciones}
            onChange={(e) => setEspecificaciones(e.target.value)}
            rows={3}
            maxLength={800}
            placeholder="Ej: sin cebolla, salsa aparte, timbre varias veces..."
            className="w-full rounded-md border border-border bg-black px-3 py-2 text-sm focus:border-accent focus:outline-none"
          />
        </div>

        <div className="space-y-1.5 border-t border-border pt-3">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="text-neutral-400">
              {cliente ? "Subtotal productos" : "Total productos"}
            </span>
            <span className={cliente ? "text-neutral-200" : "text-xl font-bold text-accent"}>
              {formatCOP(total)}
            </span>
          </div>
          {cliente && costoEnvio && (
            <>
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-neutral-400">
                  Domicilio{" "}
                  <span className="text-neutral-500">
                    · {costoEnvio.barrio ?? "zona por confirmar"}
                    {costoEnvio.nocturna ? " (nocturno)" : ""}
                  </span>
                </span>
                <span className="whitespace-nowrap text-neutral-200">
                  {formatCOP(costoEnvio.tarifa)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-border pt-2">
                <span className="text-sm font-semibold text-neutral-200">Total</span>
                <span className="text-xl font-bold text-accent">
                  {formatCOP(totalConDomicilio)}
                </span>
              </div>
            </>
          )}
        </div>
        {hayPorConfirmar && (
          <p className="text-[11px] text-amber-300/90">
            Hay productos con precio por confirmar; se ajustan al aceptar el pedido.
          </p>
        )}
        {cliente && costoEnvio && !costoEnvio.barrio && (
          <p className="text-[11px] text-amber-300/90">
            No identificamos tu barrio en la dirección. Se aplica la tarifa general de{" "}
            {formatCOP(costoEnvio.tarifaBase)}; si tu barrio es diferente, confírmalo con el
            restaurante.
          </p>
        )}
        <p className="text-[11px] text-neutral-500">
          {cliente && costoEnvio
            ? costoEnvio.nocturna
              ? `Después de las 10:00 p. m. el domicilio tiene tarifa nocturna de ${formatCOP(costoEnvio.tarifa)} y ya va incluido en el total.`
              : "El domicilio se calcula automáticamente según tu barrio y ya va incluido en el total."
            : "Inicia sesión para calcular el domicilio según tu barrio."}
        </p>

        {error && <p className="text-sm text-red-400">{error}</p>}

        {cliente ? (
          <button
            onClick={enviarPedido}
            disabled={enviando || carrito.length === 0}
            className="w-full rounded-md bg-accent py-3 font-bold text-black hover:bg-accentDark disabled:opacity-50"
          >
            {enviando ? "Enviando..." : "Enviar pedido al restaurante"}
          </button>
        ) : (
          <Link
            href="/ingresar"
            className="block w-full rounded-md bg-accent py-3 text-center font-bold text-black hover:bg-accentDark"
          >
            Inicia sesión para pedir
          </Link>
        )}
        {cliente && (
          <button onClick={abrirPedidos} className="w-full text-sm text-neutral-300 underline">
            Ver mis pedidos
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden pb-28">
      <div
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(250,204,21,0.08),transparent_55%)]"
        aria-hidden="true"
      />

      <main className="relative z-10 mx-auto w-full max-w-3xl px-3 pt-3 sm:px-5 sm:pt-5">
        <div className="mb-3 flex items-center justify-between gap-2 px-1 text-xs">
          <Link href="/" className="text-neutral-400 hover:text-accent">
            ← Inicio
          </Link>
          <div className="flex items-center gap-3">
            {!authReady ? null : cliente ? (
              <>
                <span className="hidden text-neutral-400 sm:inline">
                  Hola, {cliente.nombre.split(" ")[0]}
                </span>
                <button
                  onClick={abrirPedidos}
                  className="font-semibold text-accent underline underline-offset-2"
                >
                  Mis pedidos
                </button>
                <button onClick={logout} className="text-neutral-400 hover:text-red-300">
                  Salir
                </button>
              </>
            ) : (
              <>
                <Link href="/ingresar" className="text-neutral-300 hover:text-accent">
                  Ingresar
                </Link>
                <Link
                  href="/registro"
                  className="rounded-md bg-accent px-3 py-1.5 font-semibold text-black hover:bg-accentDark"
                >
                  Crear cuenta
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="marco-carta overflow-hidden">
          <div className="menu-lamps" aria-hidden="true">
            <div className="lamp lamp-1">
              <span className="cord" />
              <span className="shade" />
            </div>
            <div className="lamp lamp-2">
              <span className="cord" />
              <span className="shade" />
            </div>
            <div className="lamp lamp-3">
              <span className="cord" />
              <span className="shade" />
            </div>
          </div>

          <div className="relative z-10 px-4 pb-8 pt-28 sm:px-10 sm:pt-36">
            <header className="text-center">
              <p className="text-[10px] font-bold uppercase tracking-[0.45em] text-accent/80">
                Bienvenidos a
              </p>
              <h1 className="font-poster mt-2 text-4xl uppercase tracking-[0.06em] text-white sm:text-6xl">
                La Mordida
              </h1>
              <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.42em] text-accent sm:text-xs">
                Fabricamos sabores
              </p>
              <p className="mx-auto mt-5 max-w-md text-sm leading-relaxed text-neutral-300">
                Explora nuestra carta y toca una categoría para descubrir sus productos,
                descripciones y precios.
              </p>
            </header>

            <div className="mx-auto mt-8 flex max-w-md items-center gap-3" aria-hidden="true">
              <span className="h-px flex-1 bg-gradient-to-r from-transparent to-accent/50" />
              <span className="text-accent/80">✦</span>
              <span className="h-px flex-1 bg-gradient-to-l from-transparent to-accent/50" />
            </div>

            <section id="categorias" className="scroll-mt-6 pt-7">
              <h2 className="font-poster text-center text-2xl uppercase tracking-[0.12em] text-white sm:text-3xl">
                Nuestra carta
              </h2>
              <p className="mt-1 text-center text-xs text-neutral-400">
                Toca cada categoría para abrirla o cerrarla.
              </p>

              {authReady && !cliente && (
                <p className="mx-auto mt-4 max-w-md text-center text-[11px] text-neutral-500">
                  Para enviar tu pedido necesitas una cuenta. Puedes ver toda la carta sin
                  registrarte.
                </p>
              )}
              {cliente && (
                <p className="mx-auto mt-4 max-w-md text-center text-[11px] text-neutral-400">
                  Pedido para <span className="font-semibold text-accent">{cliente.nombre}</span> ·{" "}
                  {cliente.direccion}
                  {cliente.indicaciones ? ` — ${cliente.indicaciones}` : ""}
                </p>
              )}

              <div className="mt-6 space-y-3">
                {MENU.map((categoria) => {
                  const abierta = categoriaAbierta === categoria.id;
                  return (
                    <div key={categoria.id}>
                      <button
                        type="button"
                        onClick={() => alternarCategoria(categoria.id)}
                        aria-expanded={abierta}
                        className="ticket-btn"
                      >
                        {categoria.nombre}
                      </button>
                      {abierta && (
                        <div
                          id={`categoria-${categoria.id}`}
                          className="relative mt-5 scroll-mt-5 pb-4"
                        >
                          <CategoriaPanel
                            categoria={categoria}
                            onCerrar={cerrarCategoria}
                            onAgregar={agregar}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            <footer className="mt-10 border-t border-accent/15 pt-8 text-center">
              <div className="flex items-center justify-center gap-4">
                <span className="h-px w-14 bg-accent/60 sm:w-24" />
                <span className="font-poster text-xl uppercase tracking-[0.14em] text-accent sm:text-2xl">
                  La Mordida
                </span>
                <span className="h-px w-14 bg-accent/60 sm:w-24" />
              </div>
              <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.4em] text-accent/70 sm:text-[10px]">
                Fabricamos sabores
              </p>
            </footer>
          </div>
        </div>
      </main>

      {unidades > 0 && !mostrarCarrito && (
        <button
          onClick={() => setMostrarCarrito(true)}
          className="fixed inset-x-4 bottom-4 z-40 flex items-center justify-between gap-3 rounded-full border border-accent/40 bg-accent px-5 py-3 text-black shadow-[0_12px_34px_rgba(0,0,0,0.6)] sm:inset-x-auto sm:right-6 sm:bottom-6 sm:min-w-[320px]"
        >
          <span className="flex items-center gap-2 text-sm font-bold">
            <span className="text-lg">🛒</span>
            {unidades} {unidades === 1 ? "producto" : "productos"}
          </span>
          <span className="text-base font-black">
            {formatCOP(cliente ? totalConDomicilio : total)}
          </span>
          <span className="rounded-full bg-black px-3 py-1 text-xs font-bold text-accent">
            Ver carrito
          </span>
        </button>
      )}

      {mostrarCarrito && (
        <div className="fixed inset-0 z-50">
          <button
            aria-label="Cerrar carrito"
            onClick={() => setMostrarCarrito(false)}
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
          />
          <div className="absolute inset-x-0 bottom-0 p-3 sm:inset-0 sm:m-auto sm:h-fit sm:max-h-[92vh] sm:w-full sm:max-w-md sm:p-0">
            <div className="max-h-[90vh] overflow-auto rounded-2xl border border-accent/25 bg-[#0d0d0d] p-5 shadow-2xl">
              {contenidoCarrito(() => setMostrarCarrito(false))}
            </div>
          </div>
        </div>
      )}

      {pedidoEnviado && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="max-h-[90vh] w-full max-w-md space-y-4 overflow-auto rounded-xl border border-accent/40 bg-panel p-6">
            <div className="space-y-2 text-center">
              <div className="text-3xl">✅</div>
              <h3 className="text-xl font-bold text-accent">Pedido enviado</h3>
              <p className="text-sm text-neutral-300">
                El restaurante ya recibió tu pedido y lo está revisando. Te confirmaremos cuando lo
                acepten.
              </p>
            </div>
            <div className="border-t border-border pt-3 text-sm">
              <ListaPedido domicilio={pedidoEnviado} />
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setPedidoEnviado(null)}
                className="flex-1 rounded-md border border-border py-2 hover:border-accent"
              >
                Seguir pidiendo
              </button>
              <button
                onClick={() => {
                  setPedidoEnviado(null);
                  abrirPedidos();
                }}
                className="flex-1 rounded-md bg-accent py-2 font-semibold text-black hover:bg-accentDark"
              >
                Ver mis pedidos
              </button>
            </div>
          </div>
        </div>
      )}

      {mostrarPedidos && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-xl border border-border bg-panel p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-lg font-bold text-accent">Mis pedidos</h3>
              <button
                onClick={() => setMostrarPedidos(false)}
                className="text-neutral-400 hover:text-neutral-100"
              >
                Cerrar
              </button>
            </div>
            <div className="space-y-3 overflow-auto pr-1">
              {cargandoPedidos && <p className="text-sm text-neutral-400">Cargando...</p>}
              {!cargandoPedidos && pedidos && pedidos.length === 0 && (
                <p className="text-sm text-neutral-500">
                  Todavía no has hecho pedidos. ¡Anímate a probar la carta!
                </p>
              )}
              {pedidos?.map((pedido) => {
                const estado = ESTADOS[pedido.estado] ?? ESTADOS.pendiente;
                return (
                  <div key={pedido.id} className="space-y-2 rounded-lg border border-border p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-neutral-400">
                        {pedido.creadoEn ? new Date(pedido.creadoEn).toLocaleString("es-CO") : ""}
                      </span>
                      <span className={`rounded-full border px-2 py-0.5 text-xs ${estado.clase}`}>
                        {estado.texto}
                        {pedido.numeroTurno ? ` · #${pedido.numeroTurno}` : ""}
                      </span>
                    </div>
                    <ListaPedido domicilio={pedido} />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CategoriaPanel({
  categoria,
  onCerrar,
  onAgregar,
}: {
  categoria: MenuCategoria;
  onCerrar: () => void;
  onAgregar: (item: MenuItem) => void;
}) {
  const grupos = agrupar(categoria.items);
  const tieneGrupos = grupos.some((grupo) => grupo.nombre);

  return (
    <div className="relative">
      <div className="watermark-m" aria-hidden="true">
        <span>M</span>
      </div>

      <div className="relative z-10">
        <button
          onClick={onCerrar}
          className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-black/50 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-accent transition-colors hover:border-accent hover:bg-accent hover:text-black"
        >
          ← Menú
        </button>

        <h3 className="font-poster mt-5 text-center text-2xl uppercase tracking-wide text-white sm:text-4xl">
          {categoria.nombre}
        </h3>
        <div className="mx-auto mt-3 h-[2px] w-24 bg-accent" />

        {categoria.items.length === 0 ? (
          <p className="mx-auto max-w-sm py-10 text-center text-sm text-neutral-400">
            Estamos preparando esta sección. Muy pronto encontrarás aquí los adicionales.
          </p>
        ) : tieneGrupos ? (
          <div className="mt-7 columns-1 gap-8 sm:columns-2">
            {grupos.map((grupo) => (
              <div key={grupo.nombre || "general"} className="mb-5 break-inside-avoid">
                {grupo.nombre && (
                  <h4 className="border-b border-accent/60 pb-1 text-xs font-extrabold uppercase tracking-[0.12em] text-accent">
                    {grupo.nombre}
                  </h4>
                )}
                <div className="mt-1">
                  {grupo.items.map((item) => (
                    <FilaCompacta key={item.id} item={item} onAgregar={onAgregar} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-6">
            {categoria.items.map((item) => (
              <FilaItem key={item.id} item={item} onAgregar={onAgregar} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function FilaItem({
  item,
  onAgregar,
}: {
  item: MenuItem;
  onAgregar: (item: MenuItem) => void;
}) {
  return (
    <div className="border-b border-white/5 py-4 last:border-0">
      <div className="flex items-baseline justify-between gap-3">
        <h4 className="text-[15px] font-extrabold uppercase tracking-wide text-neutral-100 sm:text-base">
          {item.nombre}
        </h4>
        <span className="shrink-0 text-[15px] font-extrabold text-accent sm:text-base">
          {item.precio > 0 ? formatCOP(item.precio) : item.precioTexto}
        </span>
      </div>
      {item.descripcion && (
        <p className="mt-1.5 text-[13px] leading-relaxed text-neutral-400">{item.descripcion}</p>
      )}
      <div className="mt-2 flex justify-end">
        <button
          type="button"
          onClick={() => onAgregar(item)}
          className="rounded-full border border-accent/50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-accent transition-colors hover:bg-accent hover:text-black"
        >
          + Agregar
        </button>
      </div>
    </div>
  );
}

function FilaCompacta({
  item,
  onAgregar,
}: {
  item: MenuItem;
  onAgregar: (item: MenuItem) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-white/5 py-2 last:border-0">
      <span className="text-[13px] text-neutral-200">{item.nombre}</span>
      <div className="flex shrink-0 items-center gap-2">
        <span className="text-[13px] font-bold text-accent">
          {item.precio > 0 ? formatCOP(item.precio) : item.precioTexto}
        </span>
        <button
          type="button"
          onClick={() => onAgregar(item)}
          aria-label={`Agregar ${item.nombre}`}
          className="flex h-7 w-7 items-center justify-center rounded-full border border-accent/60 text-base leading-none text-accent transition-colors hover:bg-accent hover:text-black"
        >
          +
        </button>
      </div>
    </div>
  );
}

function ListaPedido({ domicilio }: { domicilio: Domicilio }) {
  const items = domicilio.items ?? [];
  const costoDomicilio = domicilio.costoDomicilio ?? 0;
  const total = domicilio.total ?? 0;
  const subtotalProductos = Math.max(0, total - costoDomicilio);
  return (
    <div className="space-y-2">
      <ul className="space-y-1">
        {items.map((item, index) => (
          <li key={item.id ?? index} className="flex gap-2 text-sm">
            <span className="font-semibold text-accent">{item.cantidad}×</span>
            <span className="flex-1">
              {item.nombre}
              {item.guarniciones && (
                <span className="block text-[11px] text-neutral-400">{item.guarniciones}</span>
              )}
              {item.notas && (
                <span className="block text-[11px] text-amber-300/90">Nota: {item.notas}</span>
              )}
            </span>
            <span className="whitespace-nowrap text-xs text-neutral-300">
              {item.precio > 0 ? formatCOP(item.precio * item.cantidad) : "Por confirmar"}
            </span>
          </li>
        ))}
      </ul>
      {domicilio.especificaciones && (
        <div className="whitespace-pre-wrap text-xs text-amber-300/90">
          Especificaciones: {domicilio.especificaciones}
        </div>
      )}
      {costoDomicilio > 0 ? (
        <div className="space-y-1 border-t border-border/60 pt-2 text-xs">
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
          <div className="flex justify-between gap-2 border-t border-border/60 pt-1 text-sm">
            <span className="font-semibold text-neutral-200">Total</span>
            <span className="font-bold text-accent">{formatCOP(total)}</span>
          </div>
        </div>
      ) : (
        <div className="flex justify-between border-t border-border/60 pt-2 text-sm">
          <span className="text-neutral-400">Total productos</span>
          <span className="font-bold text-accent">{formatCOP(total)}</span>
        </div>
      )}
    </div>
  );
}
