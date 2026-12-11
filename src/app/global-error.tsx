"use client";

import "@/compartido/tema/estilos.css";
import { PantallaRecuperacion } from "@/compartido/componentes/PantallaRecuperacion";
import { fuenteTexto, fuenteTitulo } from "@/compartido/tema/fuentes";
import { TEMA_POR_DEFECTO } from "@/compartido/tema/temas";

/**
 * Último recurso: si falla el propio layout raíz, esta pantalla lo reemplaza.
 * Trae su propio <html>, el tema y las fuentes; los estilos en línea dejan la
 * pantalla legible aunque la hoja de estilos no llegara a cargar.
 */
export default function ErrorGlobal() {
  return (
    <html
      lang="es-PE"
      data-tema={TEMA_POR_DEFECTO}
      className={`${fuenteTexto.variable} ${fuenteTitulo.variable} h-full`}
    >
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Reiniciar demo · Prototipos UNI</title>
      </head>
      <body className="flex min-h-full flex-col" style={{ margin: 0, background: "#faf7f5", color: "#1f1a19", fontFamily: "system-ui, sans-serif" }}>
        <PantallaRecuperacion />
      </body>
    </html>
  );
}
