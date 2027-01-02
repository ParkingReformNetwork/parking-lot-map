import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";

/** In the `.git` folder, which all worktrees share, so that none asks for what another already has. */
export function findSharedFolder(name: string): string {
  const gitFolder = execFileSync(
    "git",
    ["rev-parse", "--path-format=absolute", "--git-common-dir"],
    { encoding: "utf8" },
  ).trim();
  return path.join(gitFolder, name);
}

/** Returns the answer saved for this exact query. Without one, asks and saves it. */
export async function askOnce<T>(
  folder: string,
  query: string,
  ask: () => Promise<T>,
): Promise<T> {
  const hash = createHash("sha256").update(query).digest("hex").slice(0, 32);
  const filePath = path.join(folder, `${hash}.json.gz`);
  const saved = await fs.readFile(filePath).catch((err: unknown) => {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw err;
  });
  if (saved) return JSON.parse(gunzipSync(saved).toString()).answer as T;

  const answer = await ask();
  await fs.mkdir(folder, { recursive: true });
  // Renamed into place, so that a run stopped halfway leaves no broken answer.
  const unfinished = `${filePath}.${process.pid}`;
  const savedAt = new Date().toISOString();
  await fs.writeFile(
    unfinished,
    gzipSync(JSON.stringify({ savedAt, query, answer })),
  );
  await fs.rename(unfinished, filePath);
  return answer;
}
