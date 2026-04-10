export async function loadConfigTool(context, input) {
  const config = await context.loadConfig(input.configPath);
  return {
    ok: true,
    configPath: context.configPath,
    config,
  };
}
