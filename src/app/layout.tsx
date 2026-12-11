import type { Metadata, Viewport } from "next";
import "@/compartido/tema/estilos.css";
import { fuenteTexto, fuenteTitulo } from "@/compartido/tema/fuentes";
import { TEMA_POR_DEFECTO } from "@/compartido/tema/temas";
import { ReinicioPorDireccion } from "@/compartido/componentes/ReinicioPorDireccion";
import { Toaster } from "@/compartido/ui/sonner";
import { TooltipProvider } from "@/compartido/ui/tooltip";

export const metadata: Metadata = {
  title: { default: "Prototipos UNI", template: "%s · Prototipo UNI" },
  description: "Prototipos de demostración (no oficiales): Comedor UNI y La Burra UNI. Datos simulados.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es-PE"
      data-tema={TEMA_POR_DEFECTO}
      suppressHydrationWarning
      className={`${fuenteTexto.variable} ${fuenteTitulo.variable} h-full`}
    >
      <body className="flex min-h-full flex-col">
        {/* `?reiniciar=1` en cualquier ruta: borra lo guardado y deja la semilla. */}
        <ReinicioPorDireccion />
        <TooltipProvider delayDuration={300}>{children}</TooltipProvider>
        <Toaster position="top-center" offset={48} />
      </body>
    </html>
  );
}
