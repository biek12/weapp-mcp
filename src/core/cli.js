export function resolveCliArgs(argv) {
  let configPath;
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--config") {
      configPath = argv[index + 1];
      index += 1;
    }
  }
  return { configPath };
}
