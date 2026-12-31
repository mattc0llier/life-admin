import { defineConfig } from "vite";
import { cpSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

// Use the fonts, profiles and decoders shipped with this version of PDF.js.
const assets = new URL("./public/pdfjs/", import.meta.url);
mkdirSync(assets, { recursive: true });
for (const entry of ["cmaps", "standard_fonts", "iccs", "wasm", "LICENSE"]) {
  cpSync(
    new URL("./node_modules/pdfjs-dist/" + entry, import.meta.url),
    new URL(entry, assets),
    { recursive: true },
  );
}
export default defineConfig({
  base: "./",
  publicDir: fileURLToPath(new URL("./public/", import.meta.url)),
  build: { target: "es2022" },
});
