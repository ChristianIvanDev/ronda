import { test } from '@playwright/test';
import { APLICACIONES } from '../aplicaciones.ts';
import { RECORRIDOS } from './recorridos/recorridos.ts';

for (const { app, que, hacer } of RECORRIDOS) {
  test(`${APLICACIONES.find((a) => a.id === app)!.nombre}: ${que}`, async ({ page }, info) => {
    await hacer(page);
    await info.attach('ronda', { contentType: 'application/json', body: JSON.stringify({ app }) });
  });
}
