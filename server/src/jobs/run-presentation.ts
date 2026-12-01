import { createPresentationApp, loadPresentationEnvironment, preparePresentation } from './presentation-environment';

async function main() {
  const mode = process.argv[2];
  if (mode === 'prepare') {
    console.log(JSON.stringify(await preparePresentation()));
    return;
  }
  if (mode !== 'start') throw new Error('Use prepare or start.');
  await loadPresentationEnvironment();
  const port = Number(process.env.PORT);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Invalid local port.');
  const app = await createPresentationApp();
  try {
    await app.listen(port, '127.0.0.1');
    console.log(`Presentation API ready: http://127.0.0.1:${port}. Fixed fictional jobs; manual Gemini requests ${process.env.PRESENTATION_AI_ENABLED === 'true' ? 'enabled' : 'disabled'}.`);
  } catch (error) { await app.close(); throw error; }
}

main().catch(() => {
  console.error('Presentation setup/start failed. Check local PostgreSQL, presentation configuration and port. Secrets were not printed.');
  process.exitCode = 1;
});
