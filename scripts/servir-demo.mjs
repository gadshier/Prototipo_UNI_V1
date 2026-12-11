// Servidor local de la copia compilada (`out/`) para la presentación.
// Lo lanza `iniciar_demo.bat`. Solo usa Node: sin dependencias, sin internet,
// sin buscar actualizaciones.
//
//   node scripts/servir-demo.mjs [--puerto 4723] [--raiz out] [--sin-navegador]
//
// - Escucha solo en 127.0.0.1 (no pide permiso al cortafuegos).
// - Abre el navegador cuando el servidor YA está escuchando.
// - Si el puerto ya lo usa una demo abierta antes, abre el navegador sobre esa
//   demo y termina (código 0). Si lo usa otro programa, avisa (código 2).
//   Nunca cambia a otro puerto.
// - Rutas como Next con `trailingSlash`: `/comedor/` sirve `comedor/index.html`;
//   `/comedor` redirige a `/comedor/`; lo que no existe responde `404.html` con código 404.
//
// Códigos de salida: 0 bien (o demo ya abierta), 2 puerto ocupado por otro
// programa, 3 falta la copia compilada, 1 otro error.
import { spawn } from "node:child_process";
import { createReadStream, statSync } from "node:fs";
import { createServer, get } from "node:http";
import { pipeline } from "node:stream";
import { dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const HOST = "127.0.0.1";
/** Cabecera propia en todas las respuestas: así se reconoce una demo ya servida. */
const CABECERA_DEMO = "x-demo-uni";

function leerArgumentos(argv) {
  const opciones = { puerto: 4723, raiz: null, navegador: true };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--sin-navegador") opciones.navegador = false;
    else if (a === "--puerto") opciones.puerto = argv[++i];
    else if (a === "--raiz") opciones.raiz = argv[++i];
  }
  return opciones;
}

const opciones = leerArgumentos(process.argv.slice(2));
const RAIZ = resolve(opciones.raiz ?? join(dirname(fileURLToPath(import.meta.url)), "..", "out"));
const PUERTO = Number(opciones.puerto);
if (!Number.isInteger(PUERTO) || PUERTO < 1 || PUERTO > 65535) {
  process.stdout.write(`
  Puerto no valido: ${opciones.puerto}. Usa un numero entero entre 1 y 65535.
`);
  process.exit(1);
}
const DIRECCION = `http://${HOST}:${PUERTO}/`;

const TIPOS = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".wasm": "application/wasm",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
};

function tipoDe(archivo) {
  return TIPOS[extname(archivo).toLowerCase()] ?? "application/octet-stream";
}

function esArchivo(ruta) {
  try {
    return statSync(ruta).isFile();
  } catch {
    return false;
  }
}

function esCarpeta(ruta) {
  try {
    return statSync(ruta).isDirectory();
  } catch {
    return false;
  }
}

function aviso(texto) {
  process.stdout.write(`${texto}\n`);
}

function abrirNavegador(url) {
  if (!opciones.navegador) return;
  try {
    const [programa, args] =
      process.platform === "win32"
        ? ["cmd.exe", ["/d", "/c", "start", '""', url]]
        : process.platform === "darwin"
          ? ["open", [url]]
          : ["xdg-open", [url]];
    const hijo = spawn(programa, args, { detached: true, stdio: "ignore", windowsHide: true, windowsVerbatimArguments: process.platform === "win32" });
    hijo.on("error", () => aviso(`  Abre el navegador y escribe: ${url}`));
    hijo.unref();
  } catch {
    aviso(`  Abre el navegador y escribe: ${url}`);
  }
}

/** Ruta del archivo dentro de RAIZ, o null si la dirección intenta salir de ella. */
function dentroDeRaiz(rutaUrl) {
  const destino = resolve(RAIZ, `.${rutaUrl}`);
  if (destino !== RAIZ && !destino.startsWith(RAIZ + sep)) return null;
  return destino;
}

function enviarArchivo(req, res, archivo, estado = 200) {
  let tamano;
  try {
    tamano = statSync(archivo).size;
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8", "X-Demo-UNI": "1" });
    res.end(req.method === "HEAD" ? undefined : "No encontrado");
    return;
  }
  res.writeHead(estado, {
    "Content-Type": tipoDe(archivo),
    "Content-Length": tamano,
    "Cache-Control": "no-cache",
    "X-Content-Type-Options": "nosniff",
    "X-Demo-UNI": "1",
  });
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  // `pipeline` cierra el archivo también si el navegador corta la descarga (F5, cambio de página).
  pipeline(createReadStream(archivo), res, () => {});
}

function enviar404(req, res) {
  const pagina = join(RAIZ, "404.html");
  if (esArchivo(pagina)) {
    enviarArchivo(req, res, pagina, 404);
    return;
  }
  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8", "X-Demo-UNI": "1" });
  res.end(req.method === "HEAD" ? undefined : "No encontrado");
}

function atender(req, res) {
  try {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { Allow: "GET, HEAD", "X-Demo-UNI": "1" });
      res.end();
      return;
    }
    // No se usa `new URL(req.url)`: `//ruta/` se leería como otro servidor.
    const crudo = (req.url ?? "/").split("#")[0];
    const corte = crudo.indexOf("?");
    const rutaCruda = corte === -1 ? crudo : crudo.slice(0, corte);
    const consulta = corte === -1 ? "" : crudo.slice(corte);
    let ruta;
    try {
      ruta = decodeURIComponent(rutaCruda);
    } catch {
      enviar404(req, res);
      return;
    }
    if (ruta.includes("\0") || !ruta.startsWith("/")) {
      enviar404(req, res);
      return;
    }
    ruta = ruta.replace(/\\/g, "/");
    // `//comedor/admin/` -> `/comedor/admin/` (misma dirección, sin barras repetidas).
    if (/\/{2,}/.test(ruta)) {
      res.writeHead(301, { Location: `${encodeURI(ruta.replace(/\/{2,}/g, "/"))}${consulta}`, "X-Demo-UNI": "1" });
      res.end();
      return;
    }
    const destino = dentroDeRaiz(ruta);
    if (destino === null) {
      enviar404(req, res);
      return;
    }
    if (ruta.endsWith("/")) {
      const indice = join(destino, "index.html");
      if (esArchivo(indice)) enviarArchivo(req, res, indice);
      else enviar404(req, res);
      return;
    }
    if (esArchivo(destino)) {
      enviarArchivo(req, res, destino);
      return;
    }
    if (esCarpeta(destino) && esArchivo(join(destino, "index.html"))) {
      res.writeHead(301, { Location: `${encodeURI(ruta)}/${consulta}`, "X-Demo-UNI": "1" });
      res.end();
      return;
    }
    enviar404(req, res);
  } catch {
    if (!res.headersSent) res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Error del servidor local");
  }
}

/**
 * ¿La demo ya está servida en ese puerto? Solo si responde con la cabecera
 * propia `X-Demo-UNI: 1`. Siempre resuelve (como mucho en 2 s): un programa que
 * acepta la conexión y no responde, o que corta, cuenta como «otro programa».
 */
function demoYaServida() {
  return new Promise((listo) => {
    let hecho = false;
    let peticion;
    const terminar = (valor) => {
      if (hecho) return;
      hecho = true;
      clearTimeout(limite);
      peticion?.destroy();
      listo(valor);
    };
    const limite = setTimeout(() => terminar(false), 2000);
    try {
      peticion = get(DIRECCION, { timeout: 1500 }, (res) => {
        // No hace falta el cuerpo: se decide por la cabecera y se corta.
        terminar(res.headers[CABECERA_DEMO] === "1");
        res.destroy();
      });
      peticion.on("timeout", () => terminar(false));
      peticion.on("error", () => terminar(false));
      peticion.on("close", () => terminar(false));
    } catch {
      terminar(false);
    }
  });
}

if (!esArchivo(join(RAIZ, "index.html"))) {
  aviso("");
  aviso(`  No se encuentra la copia compilada (${join(RAIZ, "index.html")}).`);
  aviso("  Primero hay que compilar con:  npm run build");
  process.exit(3);
}

const servidor = createServer(atender);

servidor.on("error", async (error) => {
  if (error && error.code === "EADDRINUSE") {
    if (await demoYaServida()) {
      aviso("");
      aviso(`  La demo ya estaba abierta en ${DIRECCION} (otra ventana la sirve).`);
      aviso("  Se abre el navegador sobre esa demo. Esta ventana se puede cerrar.");
      abrirNavegador(DIRECCION);
      setTimeout(() => process.exit(0), 300);
      return;
    }
    aviso("");
    aviso(`  El puerto ${PUERTO} lo esta usando otro programa que no es la demo.`);
    aviso("  Cierra ese programa (o reinicia el equipo) y vuelve a abrir iniciar_demo.bat.");
    process.exit(2);
  }
  aviso("");
  aviso(`  No se pudo iniciar el servidor: ${error?.message ?? error}`);
  process.exit(1);
});

servidor.listen(PUERTO, HOST, () => {
  aviso("");
  aviso(`  Demo disponible en ${DIRECCION}`);
  aviso("  Si el navegador no se abre solo, escribe esa direccion.");
  aviso(`  Para reiniciar todo:  ${DIRECCION}?reiniciar=1`);
  aviso("  No cierres esta ventana durante la presentacion.");
  aviso("");
  abrirNavegador(DIRECCION);
});

// Ctrl+C o cerrar: salida limpia (código 0), sin mensajes de error falsos.
for (const senal of ["SIGINT", "SIGTERM", "SIGBREAK"]) {
  process.on(senal, () => {
    servidor.close();
    process.exit(0);
  });
}
