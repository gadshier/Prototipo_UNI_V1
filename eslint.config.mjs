import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/*
 * Reglas de dependencia entre capas.
 * Cada bloque prohíbe importaciones según la carpeta del archivo.
 */

const MODULOS = ["comedor", "burra"];

const importacionesDe = (modulo, capas) => capas.map((capa) => `@/${modulo}/${capa}/**`);

/** Prohíbe que un módulo importe al otro. */
const reglasEntreModulos = MODULOS.map((modulo) => {
  const otro = MODULOS.find((m) => m !== modulo);
  return {
    files: [`src/${modulo}/**/*.{ts,tsx}`],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [`@/${otro}`, `@/${otro}/**`, `**/${otro}/**`],
              message: `«${modulo}» y «${otro}» no se importan entre sí.`,
            },
          ],
        },
      ],
    },
  };
});

/** dominio/: puro y determinista. */
const reglasDominio = MODULOS.map((modulo) => {
  const otro = MODULOS.find((m) => m !== modulo);
  return {
    files: [`src/${modulo}/dominio/**/*.{ts,tsx}`],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "react", message: "dominio/ no usa React." },
            { name: "react-dom", message: "dominio/ no usa React." },
            { name: "zustand", message: "dominio/ no usa Zustand." },
          ],
          patterns: [
            { group: ["next", "next/**", "zustand/**"], message: "dominio/ no usa Next ni Zustand." },
            { group: ["@/compartido/**"], message: "dominio/ no depende de la UI compartida." },
            {
              group: [...importacionesDe(modulo, ["aplicacion", "datos", "ui"]), "**/aplicacion/**", "**/datos/**", "**/ui/**"],
              message: "dominio/ no importa capas superiores.",
            },
            { group: [`@/${otro}`, `@/${otro}/**`, `**/${otro}/**`], message: "Módulos independientes." },
          ],
        },
      ],
      "no-restricted-globals": [
        "error",
        { name: "window", message: "dominio/ es puro: recibe lo que necesite por parámetro." },
        { name: "document", message: "dominio/ es puro." },
        { name: "localStorage", message: "dominio/ no persiste; eso es de aplicacion/." },
        { name: "sessionStorage", message: "dominio/ no persiste." },
      ],
      "no-restricted-properties": [
        "error",
        { object: "Date", property: "now", message: "La hora entra como parámetro `ahora`." },
        { object: "Math", property: "random", message: "El azar entra como parámetro (semilla)." },
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector: "NewExpression[callee.name='Date'][arguments.length=0]",
          message: "`new Date()` sin argumentos lee la hora real; usa el reloj de demostración.",
        },
      ],
    },
  };
});

/** datos/: semilla; solo puede apoyarse en dominio/ (tipos y funciones puras). */
const reglasDatos = MODULOS.map((modulo) => ({
  files: [`src/${modulo}/datos/**/*.{ts,tsx}`],
  rules: {
    "@typescript-eslint/no-restricted-imports": [
      "error",
      {
        paths: [{ name: "react", message: "datos/ es solo semilla." }, { name: "zustand", message: "datos/ es solo semilla." }],
        patterns: [
          { group: ["next", "next/**", "@/compartido/**"], message: "datos/ es solo semilla." },
          { group: [...importacionesDe(modulo, ["aplicacion", "ui"]), "**/aplicacion/**", "**/ui/**"], message: "datos/ no importa capas superiores." },
          { group: [`@/${MODULOS.find((m) => m !== modulo)}/**`], message: "Módulos independientes." },
        ],
      },
    ],
    "no-restricted-properties": [
      "error",
      { object: "Date", property: "now", message: "La semilla es determinista." },
      { object: "Math", property: "random", message: "La semilla es determinista." },
    ],
  },
}));

/** aplicacion/: no importa la UI. */
const reglasAplicacion = MODULOS.map((modulo) => ({
  files: [`src/${modulo}/aplicacion/**/*.{ts,tsx}`],
  rules: {
    "@typescript-eslint/no-restricted-imports": [
      "error",
      {
        patterns: [
          { group: [...importacionesDe(modulo, ["ui"]), "**/ui/**"], message: "aplicacion/ no importa ui/." },
          { group: ["@/compartido/ui/**", "@/compartido/componentes/**"], message: "aplicacion/ no usa componentes." },
          { group: ["next", "next/**"], message: "aplicacion/ no depende de Next." },
          { group: [`@/${MODULOS.find((m) => m !== modulo)}/**`], message: "Módulos independientes." },
        ],
      },
    ],
  },
}));

/** ui/: lee aplicacion/; de dominio/ solo tipos; nunca datos/. */
const reglasUi = MODULOS.map((modulo) => ({
  files: [`src/${modulo}/ui/**/*.{ts,tsx}`],
  rules: {
    "@typescript-eslint/no-restricted-imports": [
      "error",
      {
        patterns: [
          {
            group: [`@/${modulo}/dominio/**`, "**/dominio/**"],
            allowTypeImports: true,
            message: "ui/ solo importa TIPOS de dominio/; los cálculos y cambios vienen de aplicacion/.",
          },
          { group: [`@/${modulo}/datos/**`, "**/datos/**"], message: "ui/ no lee la semilla; usa aplicacion/." },
          { group: ["zustand", "zustand/**"], message: "ui/ usa los ganchos/selectores que exporta aplicacion/." },
          { group: [`@/${MODULOS.find((m) => m !== modulo)}/**`], message: "Módulos independientes." },
        ],
      },
    ],
  },
}));

/** app/: solo compone pantallas y marcos. */
const reglasApp = {
  files: ["src/app/**/*.{ts,tsx}"],
  rules: {
    "@typescript-eslint/no-restricted-imports": [
      "error",
      {
        patterns: [
          {
            group: MODULOS.flatMap((m) => importacionesDe(m, ["dominio", "aplicacion", "datos"])),
            message: "src/app solo compone pantallas de ui/; sin lógica.",
          },
          { group: ["zustand", "zustand/**"], message: "src/app no maneja estado." },
        ],
      },
    ],
  },
};

/** compartido/: no conoce los módulos. */
const reglasCompartido = {
  files: ["src/compartido/**/*.{ts,tsx}"],
  rules: {
    "@typescript-eslint/no-restricted-imports": [
      "error",
      {
        patterns: [
          { group: MODULOS.flatMap((m) => [`@/${m}`, `@/${m}/**`]), message: "compartido/ no depende de comedor/ ni burra/." },
        ],
      },
    ],
  },
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  ...reglasEntreModulos,
  ...reglasDominio,
  ...reglasDatos,
  ...reglasAplicacion,
  ...reglasUi,
  reglasApp,
  reglasCompartido,
  globalIgnores([".next/**", "out/**", "build/**", "coverage/**", "next-env.d.ts"]),
]);

export default eslintConfig;
