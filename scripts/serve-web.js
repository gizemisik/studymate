const http = require("http");
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const dist = path.resolve(__dirname, "..", "dist");
const port = Number(process.env.PORT || 8090);
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml",
};

http.createServer((request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`);
  let pathname = decodeURIComponent(url.pathname);
  if (pathname.startsWith("/studymate/")) pathname = pathname.slice("/studymate".length);
  if (pathname === "/studymate") pathname = "/";
  if (pathname === "/") pathname = "/index.html";

  const dosya = path.resolve(dist, `.${pathname}`);
  if (!dosya.startsWith(dist + path.sep)) {
    response.writeHead(403).end();
    return;
  }

  fs.stat(dosya, (hata, bilgi) => {
    const hedef = !hata && bilgi.isFile() ? dosya : path.join(dist, "index.html");
    fs.readFile(hedef, (okumaHatasi, veri) => {
      if (okumaHatasi) {
        response.writeHead(404).end("Bulunamadı");
        return;
      }
      const uzanti = path.extname(hedef);
      const icerikTuru = mime[uzanti] || "application/octet-stream";
      const basliklar = {
        "Content-Type": icerikTuru,
        "Cache-Control": uzanti === ".html" ? "no-cache" : "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      };
      const kabulGzip = request.headers["accept-encoding"]?.includes("gzip");
      const sikistirilabilir = [".html", ".js", ".css", ".json", ".svg"].includes(uzanti);
      if (kabulGzip && sikistirilabilir) {
        basliklar["Content-Encoding"] = "gzip";
        basliklar["Vary"] = "Accept-Encoding";
        response.writeHead(200, basliklar);
        response.end(zlib.gzipSync(veri));
        return;
      }
      response.writeHead(200, basliklar);
      response.end(veri);
    });
  });
}).listen(port, () => {
  console.log(`StudyMate production preview: http://localhost:${port}/studymate/`);
});
