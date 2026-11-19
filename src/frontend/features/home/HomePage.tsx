import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-lg w-full bg-panel border border-border rounded-xl p-8 text-center space-y-6">
        <h1 className="text-3xl font-bold text-accent">Domicilios</h1>
        <p className="text-neutral-400">Registra o confirma tus datos para realizar tu pedido por WhatsApp.</p>
        <div className="flex justify-center">
          <Link href="/registro" className="bg-accent text-black font-semibold px-5 py-3 rounded-md hover:bg-accentDark">Continuar</Link>
        </div>
      </div>
    </main>
  );
}
