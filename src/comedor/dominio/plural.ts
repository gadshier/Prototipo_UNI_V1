/** Ayudante único de plurales del Comedor (dominio y pantallas): singular con 1 y con −1. */
export function plural(n: number, singular: string, enPlural: string): string {
  return `${n} ${Math.abs(n) === 1 ? singular : enPlural}`;
}
