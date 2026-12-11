import { UtensilsCrossed } from "lucide-react";
import type { Menu } from "@/comedor/aplicacion";
import { Desplegable } from "./Desplegable";

type Props = {
  menu: Menu;
};

/** Valores nutricionales redondeados para leer de un vistazo (p. ej. 1 134 kcal). */
const redondear = (valor: number) => Math.round(valor).toLocaleString("es-PE");

/** Tarjeta de menú del servicio con componentes; la información nutricional va en un desplegable cerrado. */
export function TarjetaMenu({ menu }: Props) {
  const filas: { etiqueta: string; valor: string }[] = [
    ...(menu.entrada ? [{ etiqueta: "Entrada", valor: menu.entrada }] : []),
    { etiqueta: "Segundo", valor: menu.segundo },
    { etiqueta: "Refresco", valor: menu.refresco },
    { etiqueta: "Postre", valor: menu.postre },
  ];

  return (
    <section className="flex flex-col gap-4 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1">
      <div className="flex items-start gap-3">
        <div
          aria-hidden
          className="grid size-11 shrink-0 place-items-center rounded-control bg-hundida text-acento"
        >
          <UtensilsCrossed className="size-5" strokeWidth={1.75} />
        </div>
        <div className="min-w-0">
          <h2 className="titulo-seccion text-subtitulo text-texto">Menú del servicio</h2>
          <p className="text-nota text-texto-suave">Ración completa de comedor universitario</p>
        </div>
      </div>

      <dl className="flex flex-col divide-y divide-linea border-t border-b border-linea">
        {filas.map((fila) => (
          <div key={fila.etiqueta} className="flex items-baseline justify-between gap-4 py-2.5">
            <dt className="shrink-0 text-cuerpo-sm text-texto-suave">{fila.etiqueta}</dt>
            <dd className="text-right text-cuerpo-sm font-semibold text-texto">{fila.valor}</dd>
          </div>
        ))}
      </dl>

      <Desplegable titulo="Información nutricional de muestra" resumen="Por ración" variante="nota">
        <div className="grid grid-cols-2 gap-2 @lg:grid-cols-4">
          <div className="rounded-control bg-hundida px-3 py-2">
            <p className="text-nota text-texto-suave">Energía</p>
            <p className="cifras text-cuerpo-sm font-semibold text-texto">{redondear(menu.nutricion.kcal)} kcal</p>
          </div>
          <div className="rounded-control bg-hundida px-3 py-2">
            <p className="text-nota text-texto-suave">Proteínas</p>
            <p className="cifras text-cuerpo-sm font-semibold text-texto">{redondear(menu.nutricion.proteinas)} g</p>
          </div>
          <div className="rounded-control bg-hundida px-3 py-2">
            <p className="text-nota text-texto-suave">Carbohidratos</p>
            <p className="cifras text-cuerpo-sm font-semibold text-texto">{redondear(menu.nutricion.carbohidratos)} g</p>
          </div>
          <div className="rounded-control bg-hundida px-3 py-2">
            <p className="text-nota text-texto-suave">Grasas</p>
            <p className="cifras text-cuerpo-sm font-semibold text-texto">{redondear(menu.nutricion.grasas)} g</p>
          </div>
        </div>
      </Desplegable>
    </section>
  );
}
