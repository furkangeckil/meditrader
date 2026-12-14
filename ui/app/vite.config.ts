import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Aşama 0a: view dosyaları `../data/*.view.json` (tools/medi-view üretir). Geliştirme sunucusu onları listeler ve sunar.
const DATA_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../data");

function viewData(): Plugin {
  return {
    name: "medi-view-data",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url ?? "";
        if (url === "/api/runs") {
          const files = fs.existsSync(DATA_DIR)
            ? fs.readdirSync(DATA_DIR).filter((f) => f.endsWith(".view.json")).sort()
            : [];
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(files));
          return;
        }
        const m = url.match(/^\/api\/runs\/([\w.-]+\.view\.json)$/);
        if (m) {
          const p = path.join(DATA_DIR, m[1]);
          if (!fs.existsSync(p)) {
            res.statusCode = 404;
            res.end();
            return;
          }
          res.setHeader("Content-Type", "application/json");
          fs.createReadStream(p).pipe(res);
          return;
        }
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), viewData()],
});
