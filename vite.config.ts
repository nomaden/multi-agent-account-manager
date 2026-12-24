import { defineConfig } from "vite";

const host = process.env.TAURI_DEV_HOST;

export default defineConfig({
  clearScreen: false,
  build: {
    // PlongoZ: bundle kecil, tanpa sourcemap, aset tidak di-inline base64
    minify: "esbuild",
    cssMinify: true,
    sourcemap: false,
    assetsInlineLimit: 0,
    target: "es2021",
  },
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host
      ? {
          protocol: "ws",
          host,
          port: 1421,
        }
      : undefined,
    watch: {
      ignored: ["**/src-tauri/**"],
    },
  },
});
