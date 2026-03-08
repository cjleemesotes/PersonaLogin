#!/usr/bin/env node
import * as esbuild from "esbuild";
import { copyFileSync, mkdirSync, watch } from "fs";
import { createServer, request as httpRequest } from "http";
import { request as httpsRequest } from "https";
import { readFileSync } from "fs";
import { resolve, dirname, extname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const deployDir = resolve(root, "deploy");
const PORT = 8090;

const MIME_TYPES = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".map": "application/json",
  ".css": "text/css",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

mkdirSync(deployDir, { recursive: true });

function copyHtml() {
  copyFileSync(
    resolve(root, "src/html/index.html"),
    resolve(deployDir, "index.html")
  );
}

async function build() {
  copyHtml();
  try {
    await esbuild.build({
      entryPoints: [resolve(root, "src/index.ts")],
      bundle: true,
      format: "esm",
      target: "es2020",
      outfile: resolve(deployDir, "app.js"),
      sourcemap: true,
      minify: false,
      logLevel: "silent",
    });
    console.log(`[${new Date().toLocaleTimeString()}] Build OK`);
  } catch (err) {
    console.error(`[${new Date().toLocaleTimeString()}] Build FAILED:`, err.message);
  }
}

// Initial build
await build();

// File watcher
const srcDir = resolve(root, "src");
console.log(`[dev-server] Watching ${srcDir} for changes…`);

watch(srcDir, { recursive: true }, (event, filename) => {
  if (filename) {
    console.log(`[dev-server] Changed: ${filename}`);
    build();
  }
});

// Proxy targets: path prefix -> { host, port, secure }
const PROXY_ROUTES = {
  "/api/": { host: "hiro.temporalabs.com", port: 443, secure: true },
};

function tryProxy(req, res) {
  const urlPath = req.url ?? "/";
  for (const [prefix, target] of Object.entries(PROXY_ROUTES)) {
    if (urlPath.startsWith(prefix)) {
      // Handle CORS preflight
      if (req.method === "OPTIONS") {
        res.writeHead(204, {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Authorization",
          "Access-Control-Max-Age": "86400",
        });
        res.end();
        return true;
      }

      const doRequest = target.secure ? httpsRequest : httpRequest;
      const proxyReq = doRequest(
        {
          hostname: target.host,
          port: target.port,
          path: urlPath,
          method: req.method,
          headers: { ...req.headers, host: target.host },
        },
        (proxyRes) => {
          res.writeHead(proxyRes.statusCode, {
            ...proxyRes.headers,
            "Access-Control-Allow-Origin": "*",
          });
          proxyRes.pipe(res);
        }
      );
      proxyReq.on("error", (err) => {
        console.error(`[proxy] ${err.message}`);
        res.writeHead(502, { "Content-Type": "text/plain" });
        res.end("Bad Gateway");
      });
      req.pipe(proxyReq);
      return true;
    }
  }
  return false;
}

// HTTP server
const server = createServer((req, res) => {
  if (tryProxy(req, res)) return;

  let urlPath = req.url ?? "/";
  if (urlPath === "/") urlPath = "/index.html";

  const filePath = resolve(deployDir, urlPath.slice(1));
  const ext = extname(filePath);
  const contentType = MIME_TYPES[ext] ?? "application/octet-stream";

  try {
    const content = readFileSync(filePath);
    res.writeHead(200, {
      "Content-Type": contentType,
      "Cache-Control": "no-cache",
      "Access-Control-Allow-Origin": "*",
    });
    res.end(content);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Not found");
  }
});

server.listen(PORT, () => {
  console.log(`[dev-server] Listening on http://localhost:${PORT}`);
});
