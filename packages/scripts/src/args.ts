export type Pkg = "primary" | "ct";

interface Args {
  pkg: Pkg;
  cityName: string;
}

export function determineArgs(
  scriptCommand: string,
  processArgv: string[],
): Args {
  if (processArgv.length !== 2) {
    throw new Error(
      `Must provide exactly two arguments: 1) either 'ct' or 'primary' for the app and 2) the city name. For example,
       pnpm -F scripts ${scriptCommand} 'primary' 'Columbus, OH'
       `,
    );
  }
  const [pkg, cityName] = processArgv;
  if (pkg !== "ct" && pkg !== "primary") {
    throw new Error(`Unrecognized package '${pkg}'. Must be 'ct' or 'primary'`);
  }
  return { pkg, cityName };
}
