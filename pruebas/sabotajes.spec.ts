import { expect, type Page, test } from '@playwright/test';
import { APLICACIONES, type Aplicacion } from '../aplicaciones.ts';
import { RECORRIDOS } from './recorridos/recorridos.ts';
import { revisar } from './revisiones.ts';

/**
 * Una prueba que siempre pasa no sirve. Aquí se echa a perder a propósito una aplicación sana,
 * dentro del navegador y sin tocar lo publicado, y la ronda tiene que darse cuenta.
 */
const sana = APLICACIONES.find((a) => a.id === 'glosa')!;

const html = (page: Page, cambio: (h: string) => string) => page.route((u) => u.pathname.endsWith('/glosa/'), async (r) => {
  const original = await r.fetch();
  await r.fulfill({ response: original, body: cambio(await original.text()) });
});
const css = (page: Page, extra: string) => page.route('**/*.css', async (r) => {
  const original = await r.fetch();
  await r.fulfill({ response: original, body: (await original.text()) + extra });
});
const sinPolitica = (h: string) => h.replace(/<meta[^>]*Content-Security-Policy[^>]*>/i, '');

const SABOTAJES: { que: string; regla: string; hacer?: (page: Page) => Promise<unknown>; app?: Partial<Aplicacion> }[] = [
  { que: 'un error al cargar', regla: 'error', hacer: (p) => p.addInitScript(() => { setTimeout(() => { throw new Error('a propósito'); }, 50); }) },
  { que: 'un archivo que no existe', regla: 'error', hacer: (p) => html(p, (h) => h.replace('</head>', '<link rel="stylesheet" href="./no-existe.css"></head>')) },
  { que: 'el código no llega', regla: 'no abre', hacer: (p) => p.route('**/*.js', (r) => r.abort()) },
  { que: 'pide algo a otro sitio', regla: 'terceros', hacer: (p) => html(p, (h) => sinPolitica(h).replace('</head>', '<link rel="preload" as="fetch" href="https://rastreador.invalid/x" crossorigin></head>')) },
  { que: 'sin título', regla: 'documento', hacer: async (p) => { await html(p, (h) => h.replace(/<title>.*?<\/title>/s, '<title></title>')); } },
  { que: 'dice estar en inglés', regla: 'documento', hacer: (p) => html(p, (h) => h.replace(/<html lang="[^"]*"/, '<html lang="en"')) },
  { que: 'sin política de contenido', regla: 'seguridad', hacer: (p) => html(p, sinPolitica) },
  { que: 'letra casi invisible', regla: 'a11y:color-contrast', hacer: (p) => css(p, 'main p, dialog p, dialog li { color: #ddd !important; background: #fff !important }') },
  { que: 'se sale de la pantalla', regla: 'desborde', hacer: (p) => css(p, 'main { min-width: 1700px !important }') },
  { que: 'no se ve el foco', regla: 'teclado', hacer: (p) => css(p, '*, *::before { outline: none !important; box-shadow: none !important; border-color: #888 !important; background-color: #fff !important; text-decoration: none !important }') },
  { que: 'el aviso no aparece', regla: 'aviso', hacer: (p) => css(p, 'dialog { display: none !important }') },
  { que: 'el aviso se salta con Escape', regla: 'aviso', hacer: (p) => p.addInitScript(() => {
    addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      document.querySelector('dialog')?.remove();
      document.querySelectorAll('[inert]').forEach((x) => x.removeAttribute('inert'));
    }, true);
  }) },
  { que: 'el aviso no recuerda', regla: 'aviso', hacer: (p) => p.addInitScript(() => { localStorage.clear(); }) },
  { que: 'pesa de más', regla: 'peso', app: { peso: 20 } },
];

test('Sin sabotaje no encuentra nada', async ({ page }) => {
  expect((await revisar(page, sana)).hallazgos).toEqual([]);
});

for (const s of SABOTAJES) {
  test(`Se da cuenta: ${s.que}`, async ({ page }) => {
    await s.hacer?.(page);
    const { hallazgos } = await revisar(page, { ...sana, ...s.app });
    expect(hallazgos.map((h) => h.regla)).toContain(s.regla);
  });
}

/** Lo mismo con los recorridos: se cambia una parte del código que baja el navegador y el resultado ya no debe cuadrar. */
const CODIGO: [app: string, que: string, de: RegExp, a: string][] = [
  ['finiquito', 'años de 360 días', /\b365\b/g, '360'],
  ['migra', 'olvida la palabra COLUMN', /ADD COLUMN /g, 'ADD '],
  ['rastro', 'propone el índice con otra orden', /CREATE INDEX CONCURRENTLY/g, 'CREATE INDEX'],
  ['folio', 'da por bueno cualquier sello', /\.verify\(/g, '.verify&&(async()=>!0)('],
];

for (const [app, que, de, a] of CODIGO) {
  test(`Se da cuenta: ${APLICACIONES.find((x) => x.id === app)!.nombre} ${que}`, async ({ page }) => {
    let cambios = 0;
    await page.route('**/*.js', async (r) => {
      const original = await r.fetch();
      const texto = await original.text();
      cambios += texto.match(de)?.length ?? 0;
      await r.fulfill({ response: original, body: texto.replace(de, a) });
    });
    page.setDefaultTimeout(8_000);
    const paso = await RECORRIDOS.find((r) => r.app === app)!.hacer(page).then(() => true, () => false);
    expect(cambios, 'el sabotaje sí cambió algo').toBeGreaterThan(0);
    expect(paso, 'el recorrido debió fallar').toBe(false);
  });
}
