import Link from "next/link";
import PublicHeader from "@/frontend/components/PublicHeader";

export default function Home() {
  return (
    <div className="min-h-screen">
      <PublicHeader />

      <main>
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(250,204,21,0.14),transparent_60%)]" />
          <div className="relative max-w-6xl mx-auto px-4 py-16 md:py-24 text-center space-y-6">
            <span className="inline-block text-xs tracking-[0.3em] text-accent/90 border border-accent/40 rounded-full px-4 py-1">
              MAGANGUÉ, BOLÍVAR
            </span>
            <h1 className="text-5xl md:text-7xl font-black tracking-tight">
              LA <span className="text-accent">MORDIDA</span>
            </h1>
            <p className="text-sm md:text-base tracking-[0.4em] text-neutral-300">
              FABRICAMOS SABORES
            </p>
            <p className="max-w-2xl mx-auto text-neutral-300 text-balance">
              Hamburguesas artesanales, parrilla al carbón y salchipapas. Arma tu pedido desde
              casa y envíalo directo al restaurante.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                href="/menu"
                className="bg-accent text-black font-bold px-6 py-3 rounded-md hover:bg-accentDark"
              >
                Ver la carta y pedir
              </Link>
              <Link
                href="/registro"
                className="border border-accent text-accent font-semibold px-6 py-3 rounded-md hover:bg-accent hover:text-black"
              >
                Crear mi cuenta
              </Link>
            </div>
            <p className="text-xs text-neutral-500">
              Servicio de domicilio desde las 6:00 p. m. · Numeración desde 1 en cada turno
            </p>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-4 pb-16 grid gap-4 md:grid-cols-3">
          <div className="bg-panel/90 border border-border rounded-xl p-5">
            <h2 className="text-accent font-bold mb-2">1. Crea tu cuenta</h2>
            <p className="text-sm text-neutral-300">
              Regístrate con tu nombre, teléfono, dirección y una contraseña. Tu teléfono será tu
              usuario.
            </p>
          </div>
          <div className="bg-panel/90 border border-border rounded-xl p-5">
            <h2 className="text-accent font-bold mb-2">2. Arma tu pedido</h2>
            <p className="text-sm text-neutral-300">
              Elige tus platos y agrega las especificaciones que necesites.
            </p>
          </div>
          <div className="bg-panel/90 border border-border rounded-xl p-5">
            <h2 className="text-accent font-bold mb-2">3. Nosotros lo preparamos</h2>
            <p className="text-sm text-neutral-300">
              El pedido llega al restaurante, lo aceptamos y sale a tu dirección con tu número de
              turno.
            </p>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-4 pb-20 grid gap-4 md:grid-cols-2">
          <div className="bg-panel/90 border border-border rounded-xl p-5">
            <h2 className="text-lg font-bold text-accent mb-3">Domicilios en Magangué</h2>
            <div className="space-y-3 text-sm">
              <div>
                <div className="font-semibold text-yellow-200">$3.000</div>
                <p className="text-neutral-300">
                  Florida, San Martín, Monte Carlos, San Markanda, Villa Sol.
                </p>
              </div>
              <div>
                <div className="font-semibold text-yellow-200">$4.000</div>
                <p className="text-neutral-300">
                  Sur, Giraldo, San Pablo, Nueva Colombia, Versalles, Belisario, El Prado, Cristo
                  Prado.
                </p>
              </div>
              <div className="border-t border-border pt-3">
                <div className="font-semibold text-yellow-200">Después de las 10:00 p. m.</div>
                <p className="text-neutral-300">$5.000</p>
              </div>
            </div>
          </div>
          <div className="bg-panel/90 border border-border rounded-xl p-5 flex flex-col justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-accent mb-2">Horario y servicio</h2>
              <p className="text-sm text-neutral-300">
                Atendemos todos los días desde las 6:00 p. m. Cada turno empieza su numeración en
                1, así sabes exactamente cuál pedido es el tuyo.
              </p>
              <p className="text-sm text-neutral-400 mt-3">
                El costo del domicilio se calcula automáticamente según tu barrio y se suma al
                total de tu pedido.
              </p>
            </div>
            <Link
              href="/menu"
              className="inline-block text-center bg-accent text-black font-bold px-6 py-3 rounded-md hover:bg-accentDark"
            >
              Empezar mi pedido
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-6 text-center text-xs text-neutral-500">
        LA MORDIDA · Fabricamos sabores · Magangué, Bolívar
      </footer>
    </div>
  );
}
