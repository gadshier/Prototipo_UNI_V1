// Añadido A2. Datos de ejemplo de «Menús por fecha» y «No recogidos». Deterministas: la fecha entra
// como parámetro y la misma fecha da siempre el mismo menú.
import { codigoReserva, numeroDeDia, type InfoNoRecogido, type PlatosMenu, type TipoServicio } from "@/comedor/dominio";

/** Platos de muestra para los días que no son hoy ni mañana (rotan según la fecha). */
const PLATOS: Record<TipoServicio, PlatosMenu[]> = {
  DESAYUNO: [
    { entrada: "", principal: "Pan con queso fresco", bebidaPostre: "Avena con manzana" },
    { entrada: "", principal: "Pan con tortilla de verduras", bebidaPostre: "Quinua con piña" },
    { entrada: "", principal: "Pan con pollo deshilachado", bebidaPostre: "Maca con leche" },
    { entrada: "", principal: "Tamal con sarsa criolla", bebidaPostre: "Café con leche" },
    { entrada: "", principal: "Pan con huevo y palta", bebidaPostre: "Kiwicha con leche" },
    { entrada: "", principal: "Camote con queso", bebidaPostre: "Emoliente" },
    { entrada: "", principal: "Pan con jamonada y lechuga", bebidaPostre: "Avena con kiwicha" },
  ],
  ALMUERZO: [
    { entrada: "Sopa de quinua", principal: "Seco de res con frejoles y arroz", bebidaPostre: "Chicha morada · fruta" },
    { entrada: "Ensalada rusa", principal: "Arroz chaufa de pollo", bebidaPostre: "Refresco de maracuyá · gelatina" },
    { entrada: "Crema de zapallo", principal: "Pescado sudado con yuca y arroz", bebidaPostre: "Limonada · fruta" },
    { entrada: "Papa a la huancaína", principal: "Estofado de pollo con arroz", bebidaPostre: "Infusión de cebada · mazamorra" },
    { entrada: "Sopa de verduras", principal: "Lentejas con pescado frito y arroz", bebidaPostre: "Refresco de piña · fruta" },
    { entrada: "Causa de atún", principal: "Tallarín saltado de pollo", bebidaPostre: "Chicha morada · arroz con leche" },
    { entrada: "Caldo de gallina", principal: "Olluquito con charqui y arroz", bebidaPostre: "Refresco de cocona · fruta" },
  ],
  CENA: [
    { entrada: "", principal: "Tallarines rojos con pollo", bebidaPostre: "Infusión de manzanilla · fruta" },
    { entrada: "", principal: "Arroz con verduras y huevo", bebidaPostre: "Infusión de anís · fruta" },
    { entrada: "", principal: "Pollo a la plancha con puré", bebidaPostre: "Infusión de hierba luisa · fruta" },
    { entrada: "", principal: "Tortilla de verduras con arroz", bebidaPostre: "Infusión de canela · fruta" },
    { entrada: "", principal: "Guiso de quinua con queso", bebidaPostre: "Infusión de muña · fruta" },
    { entrada: "", principal: "Pescado al horno con camote", bebidaPostre: "Infusión de toronjil · fruta" },
    { entrada: "", principal: "Ají de pollo con arroz", bebidaPostre: "Infusión de linaza · fruta" },
  ],
};

/** Menú de muestra de una fecha y un servicio. */
export function platosDeMuestra(fecha: string, tipo: TipoServicio): PlatosMenu {
  const lista = PLATOS[tipo];
  const i = ((numeroDeDia(fecha) % lista.length) + lista.length) % lista.length;
  return { ...lista[i] };
}

const JUSTIFICACIONES: Record<number, string> = {
  0: "Examen parcial reprogramado a la misma hora",
  2: "Cita médica en el centro de salud",
  5: "Práctica de laboratorio extendida",
  7: "Paro de transporte en su ruta",
  10: "Trámite en la oficina de matrícula",
};
const VECES = [1, 2, 1, 3, 1, 1, 2, 1, 1, 2, 1, 1];

/**
 * Seguimiento de muestra de las 12 reservas no recogidas del desayuno de la semilla (posiciones
 * 20, 41, … 251 → códigos R-000021, R-000042, … R-000252): justificación y veces en el mes.
 * Las que venzan durante la demostración no tienen datos: «Sin justificar», primera vez.
 */
export const SEGUIMIENTO_NO_RECOGIDOS: Readonly<Record<string, InfoNoRecogido>> = Object.fromEntries(
  VECES.map((vez, k) => {
    const info: InfoNoRecogido = JUSTIFICACIONES[k] ? { justificacion: JUSTIFICACIONES[k], vez } : { vez };
    return [codigoReserva(21 * (k + 1)), info];
  }),
);
