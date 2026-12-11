export type FichaIntegracionDatos = {
  titulo: string;
  urlExterna: string;
};

/** Mismo estudiante de muestra que usa la portada (`src/app/page.tsx`). */
export const ESTUDIANTE_MUESTRA = {
  nombre: "Andrea Torres",
  codigo: "20260001B",
} as const;

export type AccesoIntraluMuestra = {
  id: string;
  titulo: string;
  nota: string;
};

/** Accesos mostrados en la vista de INTRALU. */
export const ACCESOS_INTRALU: readonly AccesoIntraluMuestra[] = [
  {
    id: "matricula",
    titulo: "Control de matrícula",
    nota: "Se abre en INTRALU, que también admite la cuenta institucional",
  },
  {
    id: "notas",
    titulo: "Récord de notas",
    nota: "Se abre en INTRALU, que también admite la cuenta institucional",
  },
] as const;

export type EstadoTramiteMuestra = "Recibido" | "En evaluación" | "Atendido";

export type TramiteMuestra = {
  numero: string;
  asunto: string;
  diasAtras: number;
  estado: EstadoTramiteMuestra;
  tono: "gris" | "ambar" | "verde";
};

export const TRAMITES_MUESTRA: readonly TramiteMuestra[] = [
  {
    numero: "Exp. 0041825",
    asunto: "Solicitud de constancia de estudios",
    diasAtras: 1,
    estado: "Recibido",
    tono: "gris",
  },
  {
    numero: "Exp. 0041690",
    asunto: "Solicitud de beca de comedor universitario",
    diasAtras: 3,
    estado: "En evaluación",
    tono: "ambar",
  },
  {
    numero: "Exp. 0041312",
    asunto: "Actualización de datos en padrón universitario",
    diasAtras: 6,
    estado: "Atendido",
    tono: "verde",
  },
] as const;

const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"] as const;

/** Formatea una fecha real de hace `diasAtras` días respecto a `base` (sin depender de la configuración regional). */
export function formatearFechaRelativa(base: Date, diasAtras: number): string {
  const fecha = new Date(base.getFullYear(), base.getMonth(), base.getDate() - diasAtras);
  const dia = String(fecha.getDate()).padStart(2, "0");
  const mes = MESES_CORTOS[fecha.getMonth()];
  return `${dia} ${mes} ${fecha.getFullYear()}`;
}

export const FICHAS_INTEGRACION = {
  intralu: {
    titulo: "Portal del alumno (INTRALU)",
    urlExterna: "https://alumnos.uni.edu.pe/login",
  },
  mesaDePartes: {
    titulo: "Mesa de Partes Virtual",
    urlExterna: "https://sgduni.uni.edu.pe/portal-Web/",
  },
} as const satisfies Record<string, FichaIntegracionDatos>;
