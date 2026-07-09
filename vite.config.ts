import type { Connect } from "vite";
import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

const base = process.env.VITE_BASE_PATH ?? "/";

function convertRouteTrailingSlash(): Plugin {
  let siteBase = "/";

  return {
    name: "convert-route-trailing-slash",
    configResolved(config) {
      siteBase = config.base;
    },
    configureServer(server) {
      installConvertRedirect(server.middlewares, () => siteBase);
    },
    configurePreviewServer(server) {
      installConvertRedirect(server.middlewares, () => siteBase);
    },
  };
}

function installConvertRedirect(
  middlewares: Connect.Server,
  getBase: () => string,
) {
  middlewares.use((req, res, next) => {
    const url = req.url ?? "";
    const question = url.indexOf("?");
    const pathname = question === -1 ? url : url.slice(0, question);
    const suffix = question === -1 ? "" : url.slice(question);

    const basePath = getBase().replace(/\/$/, "");
    const convertRoot = basePath ? `${basePath}/convert` : "/convert";

    if (pathname === convertRoot) {
      res.writeHead(301, { Location: `${convertRoot}/${suffix}` });
      res.end();
      return;
    }

    next();
  });
}

export default defineConfig({
  base,
  plugins: [react(), convertRouteTrailingSlash()],
  resolve: {
    alias: {
      "@": resolve(__dirname, "src"),
    },
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        convert: resolve(__dirname, "convert/index.html"),
      },
    },
  },
});
