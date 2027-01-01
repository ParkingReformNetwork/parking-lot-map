import fs from "node:fs/promises";
import { Biome, type Configuration } from "@biomejs/js-api/nodejs";

// Biome's CLI skips .geojson files, so we format them with Biome's JSON
// formatter directly. Keep @biomejs/wasm-nodejs on the same version as
// @biomejs/biome so the output matches `pnpm fmt`.

interface BiomeProject {
  instance: Biome;
  projectKey: ReturnType<Biome["openProject"]>["projectKey"];
}

let biome: BiomeProject | undefined;

async function getBiome(): Promise<BiomeProject> {
  if (!biome) {
    const config = JSON.parse(
      await fs.readFile(
        new URL("../../../biome.json", import.meta.url),
        "utf8",
      ),
    ) as Configuration;
    const instance = new Biome();
    const { projectKey } = instance.openProject();
    instance.applyConfiguration(projectKey, config);
    biome = { instance, projectKey };
  }
  return biome;
}

export async function formatJson(content: string): Promise<string> {
  const { instance, projectKey } = await getBiome();
  const { content: formatted, diagnostics } = instance.formatContent(
    projectKey,
    content,
    { filePath: "file.json" },
  );
  if (diagnostics.length > 0) {
    throw new Error(
      `Biome could not format JSON: ${diagnostics.map((d) => d.description).join("; ")}`,
    );
  }
  return formatted;
}

export async function readJson<T>(
  filePath: string,
  description: string,
): Promise<T> {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    return JSON.parse(raw) as T;
  } catch (err: unknown) {
    const { message } = err as Error;
    throw new Error(
      `Issue reading the ${description} file path ${filePath}: ${message}`,
    );
  }
}

export async function writeJson(
  filePath: string,
  data: unknown,
): Promise<void> {
  // Biome leaves an object on one line if it was written that way, so indent
  // first. Otherwise, updating one city would reformat every other one.
  const indented = JSON.stringify(data, null, 2);
  await fs.writeFile(filePath, await formatJson(indented));
}
