// Corrige un fallo de Next 16 al compilar en Windows con `output: 'export'`:
// los archivos de precarga de segmentos se escriben en carpetas anidadas
// (`__next.burra\admin\__PAGE__.txt`) porque Next convierte solo «/» y no «\».
// El navegador los pide en forma plana (`__next.burra.admin.__PAGE__.txt`).
// Este guion crea la copia plana. En Linux (Railway) no encuentra nada que hacer.
import { copyFile, readdir, stat } from "node:fs/promises";
import { join, relative, sep } from "node:path";

const RAIZ = "out";

async function archivosDentro(carpeta) {
  const salida = [];
  for (const entrada of await readdir(carpeta, { withFileTypes: true })) {
    const ruta = join(carpeta, entrada.name);
    if (entrada.isDirectory()) salida.push(...(await archivosDentro(ruta)));
    else salida.push(ruta);
  }
  return salida;
}

async function recorrer(carpeta) {
  let copias = 0;
  for (const entrada of await readdir(carpeta, { withFileTypes: true })) {
    if (!entrada.isDirectory()) continue;
    const ruta = join(carpeta, entrada.name);
    if (entrada.name.startsWith("__next.")) {
      for (const archivo of await archivosDentro(ruta)) {
        const plano = join(carpeta, `${entrada.name}.${relative(ruta, archivo).split(sep).join(".")}`);
        await copyFile(archivo, plano);
        copias++;
      }
    } else {
      copias += await recorrer(ruta);
    }
  }
  return copias;
}

try {
  await stat(RAIZ);
} catch {
  console.error("No existe la carpeta out/: ejecuta primero `next build`.");
  process.exit(1);
}
const copias = await recorrer(RAIZ);
console.log(`corregir-export-windows: ${copias} archivo(s) de precarga copiados en forma plana.`);
