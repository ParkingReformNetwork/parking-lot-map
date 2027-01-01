import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { promisify } from "node:util";
import { brotliCompress, gzip } from "node:zlib";
import { defineConfig, type Plugin, type UserConfig } from "vite";

const REPO_ROOT = resolve(import.meta.dirname, "../..");
const INCLUDES_DIR = resolve(import.meta.dirname, "src/html");

function expandIncludes(html: string): string {
  return html.replace(
    /<include\s+src="([^"]+)"(?:\s+locals='([^']+)')?\s*><\/include>/g,
    (_include, src: string, locals: string | undefined) => {
      const values: Record<string, string> = locals ? JSON.parse(locals) : {};
      const included = readFileSync(resolve(REPO_ROOT, src), "utf8").replace(
        /\{\{\s*(\w+)\s*\}\}/g,
        (_placeholder, name: string) => {
          const value = values[name];
          if (value === undefined) {
            throw new Error(`${src} needs a value for "${name}" in locals.`);
          }
          return value;
        },
      );
      return expandIncludes(included);
    },
  );
}

/**
 * Replaces `<include src="path/from/repo/root.html"></include>` with that file.
 *
 * The optional `locals` attribute is JSON with a value for each `{{ name }}` in the file.
 */
function htmlIncludes(): Plugin {
  return {
    name: "html-includes",
    configureServer({ watcher, ws }) {
      // Vite watches only the app's `src/` and the modules it imports, and an included file is neither.
      watcher.add(INCLUDES_DIR);
      watcher.on("change", (file) => {
        if (file.startsWith(INCLUDES_DIR)) ws.send({ type: "full-reload" });
      });
    },
    transformIndexHtml: {
      order: "pre",
      handler(html, { server }) {
        const expanded = expandIncludes(html);
        // A browser can't ask the development server for a relative URL above `src/`.
        return server
          ? expanded.replaceAll(
              '"../../shared/',
              `"/@fs/${REPO_ROOT.replace(/^\//, "")}/packages/shared/`,
            )
          : expanded;
      },
    },
  };
}

function geojson(): Plugin {
  return {
    name: "geojson",
    transform: {
      filter: { id: /\.geojson$/ },
      handler(code) {
        // Browsers parse a JSON string faster than the same data as JavaScript.
        const json = JSON.stringify(JSON.parse(code));
        return {
          code: `export default JSON.parse(${JSON.stringify(json)});`,
          map: null,
          moduleType: "js",
        };
      },
    },
  };
}

/** Writes a `.gz` and a `.br` file next to each text file in the build. */
function precompress(): Plugin {
  const formats = [
    { extension: "gz", compress: promisify(gzip) },
    { extension: "br", compress: promisify(brotliCompress) },
  ] as const;
  return {
    name: "precompress",
    apply: "build",
    enforce: "post",
    generateBundle: {
      // Vite fills in the placeholders of the lazy imports in its own `generateBundle`. Any earlier, and the compressed
      // script would have the placeholders, so no parking lots would load.
      order: "post",
      async handler(_options, bundle) {
        const files = Object.values(bundle).filter(({ fileName }) =>
          /\.(html|css|js|svg|map)$/.test(fileName),
        );
        await Promise.all(
          files.flatMap((file) => {
            const content = Buffer.from(
              file.type === "chunk" ? file.code : file.source,
            );
            return formats.map(async ({ extension, compress }) => {
              this.emitFile({
                type: "asset",
                fileName: `${file.fileName}.${extension}`,
                source: await compress(content),
              });
            });
          }),
        );
      },
    },
  };
}

/** The Vite config for an app, given its folder in `packages/`. */
export default function appConfig(packageDir: string): UserConfig {
  return defineConfig({
    root: resolve(packageDir, "src"),
    // Relative, because staging and production serve the same build from different paths.
    base: "./",
    plugins: [htmlIncludes(), geojson(), precompress()],
    server: { host: "127.0.0.1", port: 1234, strictPort: true },
    build: {
      outDir: resolve(packageDir, "dist"),
      emptyOutDir: true,
      sourcemap: true,
      // Inlining Leaflet's icons would make every visitor download them with the styles.
      assetsInlineLimit: 0,
      // The data of the city boundaries makes the main script larger than Vite's limit of 500 kB.
      chunkSizeWarningLimit: 800,
    },
  });
}
