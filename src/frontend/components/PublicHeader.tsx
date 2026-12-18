"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Cliente } from "@/shared/types";

export default function PublicHeader() {
  const [cliente, setCliente] = useState<Cliente | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/cliente/me")
      .then((r) => r.json())
      .then((d) => {
        if (active) setCliente(d.cliente ?? null);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  async function logout() {
    await fetch("/api/cliente/logout", { method: "POST" });
    setCliente(null);
    window.location.href = "/";
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-black/80 backdrop-blur">
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="leading-none shrink-0">
          <span className="block whitespace-nowrap text-lg sm:text-xl font-black tracking-[0.12em] text-accent">LA MORDIDA</span>
          <span className="block whitespace-nowrap text-[9px] sm:text-[10px] tracking-[0.28em] sm:tracking-[0.34em] text-neutral-400">FABRICAMOS SABORES</span>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm">
          <Link href="/menu" className="hidden sm:inline-flex px-2 sm:px-3 py-2 rounded-md text-neutral-200 hover:text-accent">
            Menú
          </Link>
          {!ready ? null : cliente ? (
            <>
              <span className="hidden sm:inline text-neutral-400">
                Hola, <span className="text-neutral-200">{cliente.nombre.split(" ")[0]}</span>
              </span>
              <button
                onClick={logout}
                className="border border-border px-3 py-2 rounded-md text-neutral-300 hover:border-red-400 hover:text-red-300"
              >
                Salir
              </button>
            </>
          ) : (
            <>
              <Link
                href="/ingresar"
                className="whitespace-nowrap px-2 sm:px-3 py-2 rounded-md text-neutral-200 hover:text-accent"
              >
                Ingresar
              </Link>
              <Link
                href="/registro"
                className="whitespace-nowrap bg-accent text-black font-semibold px-2.5 sm:px-3 py-2 rounded-md hover:bg-accentDark"
              >
                Crear cuenta
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
