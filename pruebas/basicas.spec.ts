import { expect, test } from '@playwright/test';
import { APLICACIONES } from '../aplicaciones.ts';
import { CONOCIDOS } from './conocidos.ts';
import { revisar } from './revisiones.ts';

for (const app of APLICACIONES) {
  test(app.nombre, async ({ page }, info) => {
    const { hallazgos, peso, foto } = await revisar(page, app);
    await info.attach('ronda', { contentType: 'application/json', body: JSON.stringify({ app: app.id, peso, hallazgos }) });
    await info.attach('foto', { contentType: 'image/jpeg', body: foto });

    const conocidos = CONOCIDOS[app.id] ?? [];
    const nuevos = hallazgos.filter((h) => !conocidos.includes(h.regla));
    expect(nuevos.map((h) => `${h.regla}: ${h.detalle}`), 'problemas nuevos').toEqual([]);
  });
}
