import path from "node:path";
import { paraglideVitePlugin } from "@inlang/paraglide-js";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import svgr from "vite-plugin-svgr";

function requireEnvironmentVariable(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === "") {
    throw new Error(`${name} is not set`);
  }
  return value;
}

const backendPort = requireEnvironmentVariable("HOPLA_PORT");
const clientPort = Number(requireEnvironmentVariable("HOPLA_CLIENT_PORT"));

export default defineConfig({
  plugins: [paraglideVitePlugin({ project: "./project.inlang" }), react(), tailwindcss(), svgr()],
  build: {
    license: true,
  },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  server: {
    port: clientPort,
    strictPort: true,
    proxy: {
      "/api": `http://127.0.0.1:${backendPort}`,
      "/mcp": `http://127.0.0.1:${backendPort}`,
    },
  },
});
