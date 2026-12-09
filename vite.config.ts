import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// https://vite.dev/config/
// base "/" обязателен для BrowserRouter: прямые заходы на /catalog, /projects/<slug> и т.д.
// загружают index.html с корня, и все пути к ассетам должны быть абсолютными.
// ВАЖНО: vite-plugin-singlefile в recommended-конфиге принудительно ставит base "./",
// поэтому нужный base передаём через overrideConfig (он применяется после плагинного).
// Если сайт когда-нибудь переедет в подкаталог, поменяйте base и basename в App.tsx.
export default defineConfig({
  base: "/",
  plugins: [react(), tailwindcss(), viteSingleFile({ overrideConfig: { base: "/" } })],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});
