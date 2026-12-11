// Catálogo fijo de la demostración: nombres ficticios, menús de muestra y servicios.
import type { Menu, Servicio, TipoServicio, Turno } from "@/comedor/dominio";

const NOMBRES = [
  "Lucía", "Diego", "Valeria", "Mateo", "Camila", "Sebastián", "Daniela", "Joaquín", "Mariana", "Renzo",
  "Fernanda", "Gonzalo", "Ximena", "Bruno", "Alessandra", "Piero", "Milagros", "Rodrigo", "Kiara", "Fabricio",
  "Nicole", "Jhonatan", "Abigail", "Thiago", "Brenda", "Aldair", "Sofía", "Gerson", "Luana", "Franco",
];

const APELLIDOS = [
  "Quispe", "Huamán", "Mamani", "Flores", "Rojas", "Vargas", "Chávez", "Castillo", "Ramos", "Mendoza",
  "Salazar", "Paredes", "Cárdenas", "Espinoza", "Gutiérrez", "Navarro", "Palacios", "Villanueva", "Zevallos", "Ccori",
  "Llanos", "Arévalo", "Benites", "Cornejo", "Delgado", "Inga", "Lozano", "Medina", "Oré", "Tello",
];

/** Nombre ficticio determinista para el beneficiario número `n` (combina listas por índice). */
export function nombreFicticio(n: number): string {
  const nombre = NOMBRES[n % NOMBRES.length];
  const primero = APELLIDOS[(n * 7) % APELLIDOS.length];
  const segundo = APELLIDOS[(n * 11 + 5) % APELLIDOS.length];
  return `${nombre} ${primero} ${segundo}`;
}

/** Menús de hoy: muestra del Anexo A de los requerimientos (información nutricional de muestra). */
const MENUS_HOY: Record<TipoServicio, Menu> = {
  DESAYUNO: {
    segundo: "Pan de yema con tortilla española",
    refresco: "Quinua con manzana",
    postre: "Fruta",
    nutricion: { kcal: 583.86, proteinas: 12.8, carbohidratos: 79.48, grasas: 16.81 },
  },
  ALMUERZO: {
    entrada: "Sopa de munición",
    segundo: "Locro de zapallo con pavita al horno y arroz",
    refresco: "Infusión de cebada",
    postre: "Fruta",
    nutricion: { kcal: 1134.42, proteinas: 27.09, carbohidratos: 179.27, grasas: 32.88 },
  },
  CENA: {
    segundo: "Arroz con pollo",
    refresco: "Infusión de linaza",
    postre: "Fruta",
    nutricion: { kcal: 991.16, proteinas: 38.99, carbohidratos: 155.47, grasas: 16.84 },
  },
};

/** Menús de mañana: ejemplos ilustrativos con el mismo formato (valores de muestra). */
const MENUS_MANANA: Record<TipoServicio, Menu> = {
  DESAYUNO: {
    segundo: "Pan con queso fresco y palta",
    refresco: "Avena con kiwicha",
    postre: "Plátano",
    nutricion: { kcal: 540, proteinas: 14, carbohidratos: 82, grasas: 15 },
  },
  ALMUERZO: {
    entrada: "Crema de verduras",
    segundo: "Ají de gallina con arroz",
    refresco: "Chicha morada",
    postre: "Mazamorra morada",
    nutricion: { kcal: 1080, proteinas: 34, carbohidratos: 160, grasas: 30 },
  },
  CENA: {
    segundo: "Tallarines rojos con pollo",
    refresco: "Infusión de manzanilla",
    postre: "Fruta",
    nutricion: { kcal: 920, proteinas: 36, carbohidratos: 140, grasas: 18 },
  },
};

const hora = (h: number, m = 0) => h * 60 + m;

/** Horarios de referencia (ilustrativos): planificadas, turnos y textos informativos. */
const PLANTILLAS: Record<
  TipoServicio,
  { planificadas: number; horaServicio: number; abre: string; cierra: string; turnos: [number, number, number][] }
> = {
  DESAYUNO: { planificadas: 300, horaServicio: hora(6), abre: "05:00", cierra: "06:00", turnos: [[hora(6), hora(8), 300]] },
  ALMUERZO: {
    planificadas: 500,
    horaServicio: hora(12),
    abre: "07:00",
    cierra: "11:30",
    turnos: [
      [hora(12), hora(12, 30), 125],
      [hora(12, 30), hora(13), 125],
      [hora(13), hora(13, 30), 125],
      [hora(13, 30), hora(14), 125],
    ],
  },
  CENA: {
    planificadas: 400,
    horaServicio: hora(17, 30),
    abre: "14:30",
    cierra: "17:00",
    turnos: [
      [hora(17, 30), hora(18), 140],
      [hora(18), hora(18, 30), 140],
      [hora(18, 30), hora(19), 140],
    ],
  },
};

const ESTADOS_HOY: Record<TipoServicio, Servicio["estado"]> = {
  DESAYUNO: "CERRADO",
  ALMUERZO: "ABIERTO",
  CENA: "PLANIFICADO",
};

const TIPOS: TipoServicio[] = ["DESAYUNO", "ALMUERZO", "CENA"];

/** Los seis servicios (hoy y mañana) sin reservas. */
export function crearServicios(): Servicio[] {
  const servicios: Servicio[] = [];
  for (const fecha of ["HOY", "MANANA"] as const) {
    for (const tipo of TIPOS) {
      const id = `${fecha === "HOY" ? "hoy" : "manana"}-${tipo.toLowerCase()}`;
      const p = PLANTILLAS[tipo];
      const turnos: Turno[] = p.turnos.map(([inicio, fin, capacidad], i) => ({ id: `${id}-t${i + 1}`, inicio, fin, capacidad }));
      servicios.push({
        id,
        fecha,
        tipo,
        estado: fecha === "HOY" ? ESTADOS_HOY[tipo] : "PLANIFICADO",
        planificadas: p.planificadas,
        turnos,
        menu: (fecha === "HOY" ? MENUS_HOY : MENUS_MANANA)[tipo],
        abreReservas: p.abre,
        cierraReservas: p.cierra,
        horaServicio: p.horaServicio,
      });
    }
  }
  return servicios;
}
