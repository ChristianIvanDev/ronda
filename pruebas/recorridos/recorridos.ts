import { expect, type Page } from '@playwright/test';
import { direccion } from '../../aplicaciones.ts';
import { aceptarAviso } from '../revisiones.ts';
import { paginasDe, pdf } from './pdf.ts';

const abrir = async (page: Page, id: string) => {
  await page.goto(direccion(id));
  await aceptarAviso(page);
};
const pesos = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const dia = 86_400_000;

type Recorrido = { app: string; que: string; hacer: (page: Page) => Promise<void> };

/** Los resultados esperados se calculan aquí con la fórmula, o se saben de antemano. No se copian de la aplicación. */
export const RECORRIDOS: Recorrido[] = [
  {
    app: 'tasa',
    que: 'el pago y el CAT de un crédito sin comisiones',
    async hacer(page) {
      const [monto, anual, meses] = [100_000, 24, 12];
      const i = anual / 100 / 12;
      const pago = (monto * i) / (1 - (1 + i) ** -meses);
      const cat = ((1 + i) ** 12 - 1) * 100;

      await abrir(page, 'tasa');
      for (const nombre of ['Financiera en línea', 'Crédito de nómina']) await page.getByRole('button', { name: `Quitar ${nombre}` }).click();
      const oferta = page.getByRole('region', { name: 'Banco' });
      const poner = (campo: string, valor: number) => oferta.getByRole('textbox', { name: campo, exact: true }).fill(String(valor));
      // Primero el IVA: con las comisiones en cero y el IVA puesto, Tasa cierra esta sección mientras se escribe.
      await oferta.getByRole('checkbox', { name: /Cobran IVA/ }).uncheck({ force: true });
      await poner('Monto del crédito', monto);
      await poner('Tasa de interés anual', anual);
      await poner('Plazo', meses);
      await poner('Comisión por apertura', 0);
      await poner('Seguro en cada pago', 0);

      await expect(page.getByRole('main')).toContainText(pesos(pago));
      await expect(page.getByRole('main')).toContainText(new RegExp(`${cat.toFixed(1).replace('.', '\\.')}\\s?%`));
    },
  },
  {
    app: 'finiquito',
    que: 'el aguinaldo proporcional de una renuncia',
    async hacer(page) {
      const [sueldo, ingreso, salida] = [18_000, '2019-03-04', '2026-12-15'];
      const dias = (Date.parse(salida) - Date.parse('2026-01-01')) / dia + 1;
      const aguinaldo = (15 * dias) / 365 * (sueldo / 30);

      await abrir(page, 'finiquito');
      await page.getByRole('spinbutton', { name: /Sueldo mensual/ }).fill(String(sueldo));
      await page.getByLabel('Fecha de ingreso').fill(ingreso);
      await page.getByLabel('Último día').fill(salida);
      await page.getByText('Renuncié', { exact: true }).click();

      const fila = page.getByRole('row', { name: /Aguinaldo proporcional/ });
      await expect(fila).toContainText(pesos(aguinaldo));
      await expect(page.getByRole('row', { name: /Indemnización/ })).toHaveCount(0);
    },
  },
  {
    app: 'fraccion',
    que: 'buscar café tostado y abrir su fracción',
    async hacer(page) {
      await abrir(page, 'fraccion');
      await page.getByRole('searchbox').fill('0901.21');
      const resultado = page.getByRole('link', { name: /^0901\.21\.02/ });
      await expect(resultado).toContainText('45 %');
      await resultado.click();
      await expect(page).toHaveURL(/#\/fraccion\/0901\.21\.02$/);
      await expect(page.getByRole('main')).toContainText('Café Veracruz');
      // El enlace debe servir solo, como cuando alguien lo comparte.
      await page.reload();
      await expect(page.getByRole('main')).toContainText('Café Veracruz');
    },
  },
  {
    app: 'pacto',
    que: 'un parámetro que se vuelve obligatorio rompe, y dos versiones iguales no',
    async hacer(page) {
      const api = (obligatorio: boolean) => JSON.stringify({
        openapi: '3.0.3', info: { title: 'Prueba', version: '1.0.0' },
        paths: { '/cosas': { get: {
          parameters: [{ name: 'tipo', in: 'query', required: obligatorio, schema: { type: 'string' } }],
          responses: { 200: { description: 'bien' } },
        } } },
      }, null, 1);
      await abrir(page, 'pacto');
      const [antes, despues] = [page.getByRole('textbox').nth(0), page.getByRole('textbox').nth(1)];
      await antes.fill(api(false));
      await despues.fill(api(false));
      const resultado = page.getByRole('region', { name: 'Resultado' });
      await expect(resultado).toContainText('No hay cambios que afecten');
      await despues.fill(api(true));
      await expect(resultado).toContainText(/1 cambio rompe/);
      await expect(resultado).toContainText('GET /cosas');
    },
  },
  {
    app: 'migra',
    que: 'agregar una columna, y dejar comentado lo que borra una tabla',
    async hacer(page) {
      await abrir(page, 'migra');
      await page.getByRole('textbox', { name: /^Antes/ }).fill('CREATE TABLE a (id INTEGER PRIMARY KEY); CREATE TABLE vieja (id INTEGER PRIMARY KEY);');
      await page.getByRole('textbox', { name: /^Después/ }).fill('CREATE TABLE a (id INTEGER PRIMARY KEY, nombre VARCHAR(20));');
      const sql = page.locator('code').filter({ hasText: 'BEGIN' });
      await expect(sql).toContainText('ALTER TABLE a ADD COLUMN nombre VARCHAR(20);');
      const lineas = (await sql.innerText()).split('\n');
      expect(lineas.filter((l) => l.includes('DROP TABLE')).every((l) => l.trim().startsWith('--'))).toBe(true);
      expect(lineas.some((l) => l.includes('DROP TABLE'))).toBe(true);
    },
  },
  {
    app: 'folio',
    que: 'revisar facturas sin internet y encontrar la alterada',
    async hacer(page) {
      await abrir(page, 'folio');
      await page.waitForLoadState('networkidle');
      const traer = async (que: string) => (await page.request.get(`${direccion('folio')}ejemplos/${que}`)).body();
      const nombres = JSON.parse((await traer('indice.json')).toString()) as string[];
      const facturas = await Promise.all(nombres.map(async (name) => ({ name, mimeType: 'text/xml', buffer: await traer(encodeURIComponent(name)) })));
      // Lo que promete su portada: desde aquí ya no hay red.
      await page.context().setOffline(true);
      await page.locator('input[type=file]').first().setInputFiles(facturas);
      const cifras = page.getByRole('region', { name: 'Cifras del lote' });
      await expect(cifras).toContainText(`${facturas.length - 1} de ${facturas.length}`, { timeout: 20_000 });
      await expect(page.getByRole('main')).toContainText('1 factura tiene un sello que no corresponde a su contenido');
      await page.context().setOffline(false);
    },
  },
  {
    app: 'rastro',
    que: 'proponer el índice que falta en un plan propio',
    async hacer(page) {
      await abrir(page, 'rastro');
      await page.getByRole('textbox', { name: 'Tu plan' }).fill([
        'Seq Scan on ventas  (cost=0.00..18334.00 rows=5 width=40) (actual time=12.010..95.120 rows=4 loops=1)',
        '  Filter: (sucursal_id = 77)',
        '  Rows Removed by Filter: 999996',
        'Planning Time: 0.100 ms',
        'Execution Time: 95.200 ms',
      ].join('\n'));
      await expect(page.getByRole('main')).toContainText('leer completa la tabla «ventas»');
      await expect(page.getByRole('main')).toContainText('CREATE INDEX CONCURRENTLY ON ventas (sucursal_id);');
    },
  },
  {
    app: 'sinnube',
    que: 'unir dos PDF y contar las páginas del archivo descargado',
    async hacer(page) {
      await abrir(page, 'sinnube');
      await page.locator('input[type=file]').first().setInputFiles([
        { name: 'uno.pdf', mimeType: 'application/pdf', buffer: pdf(2) },
        { name: 'dos.pdf', mimeType: 'application/pdf', buffer: pdf(3) },
      ]);
      const bajar = page.waitForEvent('download');
      await page.getByRole('button', { name: /^Unir/ }).click();
      await page.getByRole('button', { name: /Descargar/ }).or(page.getByRole('link', { name: /Descargar/ })).first().click({ timeout: 5_000 }).catch(() => {});
      expect(await paginasDe(await (await bajar).path())).toBe(5);
    },
  },
];
