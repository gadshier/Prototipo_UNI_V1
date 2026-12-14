import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CabeceraPortal } from "@/compartido/componentes/CabeceraPortal";
import { RotuloDemo } from "@/compartido/componentes/RotuloDemo";

type ModuloPortal = {
  ruta: string;
  titulo: string;
  notaSuperior: string;
  distintivo: "Vista de muestra" | "Demostración navegable" | "Próximamente";
  esDemo: boolean;
  /** Si es `false`, la tarjeta se muestra atenuada, sin enlace ni botón. */
  disponible: boolean;
  texto: string;
  pie: string;
  boton: string;
};

/** Mismo estudiante de muestra que usa la semilla de Comedor (`src/comedor/datos/semilla.ts`). */
const ESTUDIANTE_DEMO = {
  nombre: "Andrea Torres",
  codigo: "20260001B",
} as const;

const MODULOS: readonly ModuloPortal[] = [
  {
    ruta: "/integracion/intralu/",
    titulo: "Portal del alumno (INTRALU)",
    notaSuperior: "Sistema de la universidad",
    distintivo: "Vista de muestra",
    esDemo: false,
    disponible: true,
    texto: "Matrícula, notas y datos del alumno. También admite la cuenta institucional.",
    pie: "alumnos.uni.edu.pe",
    boton: "Ver muestra",
  },
  {
    ruta: "/integracion/mesa-de-partes/",
    titulo: "Mesa de Partes Virtual",
    notaSuperior: "Sistema de la universidad",
    distintivo: "Vista de muestra",
    esDemo: false,
    disponible: true,
    texto: "Vista de muestra de trámites y estados de expedientes.",
    pie: "sgduni.uni.edu.pe",
    boton: "Ver muestra",
  },
  {
    ruta: "/comedor/estudiante/",
    titulo: "Comedor UNI",
    notaSuperior: "Servicio de alimentación",
    distintivo: "Demostración navegable",
    esDemo: true,
    disponible: true,
    texto: "Reserva de raciones con cupos a la vista, ingreso pasando el carnet y un panel donde las cifras siempre cuadran.",
    pie: "Estudiante · Operador · Administrador",
    boton: "Abrir demo",
  },
  {
    ruta: "/burra/estudiante/",
    titulo: "La Burra UNI",
    notaSuperior: "Transporte universitario",
    distintivo: "Próximamente",
    esDemo: false,
    disponible: false,
    texto: "Seguimiento simulado de los buses por ruta, tiempo estimado al paradero y avisos cuando algo falla.",
    pie: "Estudiante · Conductor · Transporte",
    boton: "Abrir demo",
  },
];

export default function Portada() {
  return (
    <div className="flex min-h-dvh flex-col pt-[var(--alto-rotulo)]">
      <RotuloDemo texto="Prototipos de demostración — datos simulados, no oficiales" />

      <CabeceraPortal>
        <div className="flex max-w-4xl flex-col gap-2">
          <h1 className="font-display text-titulo-xl font-bold">
            Los servicios del estudiante, en un solo portal
          </h1>
          <p className="text-subtitulo text-sobre-acento/85">
            Demostración del comedor, con acceso al portal del alumno y a la Mesa de Partes Virtual.
          </p>
        </div>
      </CabeceraPortal>

      <section aria-label="Sesión de demostración" className="border-b border-linea bg-superficie">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-2 md:px-8">
          <p className="text-nota text-texto-suave">Sesión de demostración · cuenta institucional</p>
          <p className="text-cuerpo-sm font-semibold text-texto">
            {ESTUDIANTE_DEMO.nombre}{" "}
            <span className="cifras font-normal text-texto-suave">· Código UNI {ESTUDIANTE_DEMO.codigo}</span>
          </p>
        </div>
      </section>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 pt-6 pb-16 md:px-8">
        <ul className="grid gap-4 md:grid-cols-2">
          {MODULOS.map(({ ruta, titulo, notaSuperior, distintivo, esDemo, disponible, texto, pie, boton }) =>
            !disponible ? (
              <li key={ruta}>
                <div
                  aria-disabled="true"
                  className="flex h-full flex-col gap-3 rounded-tarjeta border border-dashed border-linea bg-hundida p-5 opacity-75"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="text-nota text-texto-suave">{notaSuperior}</p>
                    <span className="inline-flex items-center rounded-sm border border-linea-fuerte bg-superficie px-2.5 py-0.5 text-nota font-semibold text-texto-suave">
                      {distintivo}
                    </span>
                  </div>
                  <h2 className="font-display text-titulo font-bold text-texto-suave">{titulo}</h2>
                  <p className="text-cuerpo text-texto-suave">{texto}</p>
                  <div className="mt-auto border-t border-linea pt-3">
                    <p className="text-nota text-texto-suave">{pie}</p>
                  </div>
                </div>
              </li>
            ) : (
              <li key={ruta}>
                <Link
                  href={ruta}
                  className={
                    esDemo
                      ? "group flex h-full flex-col gap-3 rounded-tarjeta border border-acento-borde bg-superficie p-5 shadow-1 transition-[box-shadow,border-color] duration-200 hover:border-acento hover:shadow-2"
                      : "group flex h-full flex-col gap-3 rounded-tarjeta border border-linea bg-superficie p-5 shadow-1 transition-[box-shadow,border-color] duration-200 hover:border-linea-fuerte hover:shadow-2"
                  }
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="text-nota text-texto-suave">{notaSuperior}</p>
                    <span
                      className={
                        esDemo
                          ? "inline-flex items-center rounded-sm border border-acento-borde bg-acento-suave px-2.5 py-0.5 text-nota font-semibold text-acento-fuerte"
                          : "inline-flex items-center rounded-sm border border-oro bg-oro-suave px-2.5 py-0.5 text-nota font-semibold text-texto"
                      }
                    >
                      {distintivo}
                    </span>
                  </div>

                  <h2
                    className={
                      esDemo
                        ? "font-display text-titulo font-bold text-acento"
                        : "font-display text-titulo font-bold text-texto"
                    }
                  >
                    {titulo}
                  </h2>

                  <p className="text-cuerpo text-texto">{texto}</p>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-linea pt-3">
                    <p className="text-nota text-texto-suave">{pie}</p>
                    <span
                      className={
                        esDemo
                          ? "inline-flex h-11 items-center gap-2 rounded-control border border-acento px-4 text-cuerpo-sm font-semibold text-acento transition-colors duration-150 group-hover:bg-acento group-hover:text-sobre-acento"
                          : "inline-flex h-11 items-center gap-2 rounded-control border border-linea-fuerte px-4 text-cuerpo-sm font-semibold text-texto transition-colors duration-150 group-hover:bg-hundida"
                      }
                    >
                      {boton}
                      <ArrowRight aria-hidden className="size-4" strokeWidth={1.75} />
                    </span>
                  </div>
                </Link>
              </li>
            ),
          )}
        </ul>

        <p className="max-w-[70ch] text-nota text-texto-suave">
          Prototipos solo de pantalla: no hay reservas reales, ni GPS en vivo, ni conexión activa todavía con INTRALU o
          Mesa de Partes. No se usan logotipos oficiales y ningún dato corresponde a personas reales.
        </p>
      </main>
    </div>
  );
}
