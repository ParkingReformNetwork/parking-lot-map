/** Changes the keys of `import.meta.glob()` from paths, like `../data/a.json`, to file names. */
export function keyByFileName<T>(
  modules: Record<string, T>,
): Record<string, T> {
  return Object.fromEntries(
    Object.entries(modules).map(([path, module]) => [
      path.slice(path.lastIndexOf("/") + 1),
      module,
    ]),
  );
}
