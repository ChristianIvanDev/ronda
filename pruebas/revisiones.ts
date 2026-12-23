import { AxeBuilder } from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { type Aplicacion, direccion } from '../aplicaciones.ts';

export type Hallazgo = { regla: string; detalle: string };
export type Captura = { hallazgos: Hallazgo[]; peso: number | null; foto: Buffer };

/** Acepta el aviso como lo haría una persona. */
export async function aceptarAviso(page: Page) {
  const dialogo = page.getByRole('dialog');
  await dialogo.waitFor();
  const casilla = dialogo.getByRole('checkbox');
  if (await casilla.count()) await casilla.check();
  await dialogo.getByRole('button', { name: /acepto/i }).click();
  await dialogo.waitFor({ state: 'hidden' });
}

/**
 * Abre la aplicación y devuelve todo lo que encuentra mal. No lanza al primer problema: el informe debe decirlos todos.
 * La usan igual las pruebas de cada aplicación y los sabotajes.
 */
export async function revisar(page: Page, app: Aplicacion): Promise<Captura> {
  const hallazgos: Hallazgo[] = [];
  const agregar = (regla: string, detalle: string) => {
    if (!hallazgos.some((h) => h.regla === regla && h.detalle === detalle)) hallazgos.push({ regla, detalle: detalle.slice(0, 220) });
  };
  const propio = new URL(direccion(app.id)).origin;
  const esChrome = page.context().browser()!.browserType().name() === 'chromium';

  page.on('pageerror', (e) => agregar('error', e.message));
  page.on('console', (m) => { if (m.type() === 'error') agregar('error', m.text()); });
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (/^https?:$/.test(url.protocol) && url.origin !== propio) agregar('terceros', `pide algo a ${url.host}`);
  });
  page.on('response', (r) => { if (r.status() >= 400) agregar('error', `${r.status()} en ${new URL(r.url()).pathname}`); });

  let peso: number | null = null;
  let abriendo = true;
  if (esChrome) {
    const red = await page.context().newCDPSession(page);
    await red.send('Network.enable');
    peso = 0;
    red.on('Network.loadingFinished', (e) => { if (abriendo) peso! += e.encodedDataLength / 1024; });
  }

  await page.goto(direccion(app.id), { waitUntil: 'load' });
  // La página está lista cuando enseña contenido propio, no cuando termina de bajar.
  const lista = await page.locator('h1, main :is(h2, button, input)').filter({ visible: true }).first().waitFor({ state: 'visible', timeout: 20_000 }).then(() => true, () => false);
  if (!lista) agregar('no abre', 'no muestra contenido después de 20 segundos');
  await page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => {});

  abriendo = false;

  await documento(page, agregar);
  await accesibilidad(page, agregar);

  const dialogo = page.getByRole('dialog');
  if (app.aviso) {
    if (await dialogo.isVisible()) {
      await page.keyboard.press('Escape');
      await page.waitForTimeout(250);
      if (await page.locator('main').evaluate((m) => !m.closest('[inert]') && !document.querySelector('dialog[open], [role=dialog]'))) {
        agregar('aviso', 'se puede saltar con Escape');
      } else {
        await aceptarAviso(page);
        await page.reload();
        await page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => {});
        if (await dialogo.isVisible()) agregar('aviso', 'lo vuelve a pedir después de aceptarlo');
      }
      await accesibilidad(page, agregar);
    } else agregar('aviso', 'no aparece al abrir por primera vez');
  }

  await desborde(page, agregar);
  await teclado(page, agregar);
  if (peso !== null && peso > app.peso) agregar('peso', `descarga ${Math.round(peso)} KB y su límite es ${app.peso}`);
  return { hallazgos, peso: peso && Math.round(peso), foto: await page.screenshot({ type: 'jpeg', quality: 60 }) };
}

type Agregar = (regla: string, detalle: string) => void;

async function documento(page: Page, agregar: Agregar) {
  const d = await page.evaluate(() => ({
    titulo: document.title.trim(),
    idioma: document.documentElement.lang,
    politica: document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.getAttribute('content') ?? '',
  }));
  if (d.titulo.length < 4) agregar('documento', 'no tiene título');
  if (!d.idioma.startsWith('es')) agregar('documento', 'no declara que está en español');
  if (!d.politica) agregar('seguridad', 'no declara política de contenido');
  else if (/script-src[^;]*'unsafe-(inline|eval)'/.test(d.politica)) agregar('seguridad', 'permite scripts incrustados');
}

async function accesibilidad(page: Page, agregar: Agregar) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  for (const v of violations) agregar(`a11y:${v.id}`, `${v.help} (${v.nodes.length}, ${v.nodes[0]!.target.join(' ')}${/ratio of [\d.]+/.exec(v.nodes[0]!.failureSummary ?? '')?.[0].replace('ratio of', ':') ?? ''})`);
}

async function desborde(page: Page, agregar: Agregar) {
  const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (sobra > 1) agregar('desborde', `se sale ${sobra} px por la derecha`);
}

/** Con Tab se llega a algo, y se nota dónde está el foco. */
async function teclado(page: Page, agregar: Agregar) {
  if (page.viewportSize()!.width < 600) return;
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  let llegados = 0;
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab');
    const foco = await page.evaluate(() => {
      const e = document.activeElement as HTMLElement | null;
      if (!e || e === document.body) return null;
      const ver = () =>
        // Algunos editores dibujan el foco en un contenedor, no en el campo.
        [e, e.parentElement, e.parentElement?.parentElement, e.parentElement?.parentElement?.parentElement, ...e.children].filter((x) => !!x).map((x) => {
        const s = getComputedStyle(x);
        return [s.outlineStyle === 'none' ? '' : s.outlineWidth + s.outlineColor, s.boxShadow, s.borderColor, s.backgroundColor, s.textDecoration].join();
      }).join('|');
      const con = ver();
      e.blur();
      const sin = ver();
      e.focus({ focusVisible: true } as FocusOptions);
      return { nota: con !== sin, que: (e.getAttribute('aria-label') ?? e.textContent ?? e.tagName).trim().slice(0, 40) || e.tagName };
    });
    if (!foco) continue;
    llegados++;
    if (!foco.nota) agregar('teclado', `no se ve el foco en «${foco.que}»`);
  }
  if (!llegados) agregar('teclado', 'con Tab no se llega a ningún control');
}
