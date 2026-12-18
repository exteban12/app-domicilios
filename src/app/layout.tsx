import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LA MORDIDA · Fabricamos sabores",
  description: "Carta, pedidos y domicilios de LA MORDIDA en Magangué, Bolívar.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="antialiased bg-[#0a0a0a] text-neutral-100 min-h-screen">
        {children}
      </body>
    </html>
  );
}
