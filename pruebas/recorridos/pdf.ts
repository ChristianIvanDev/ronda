import { readFile } from 'node:fs/promises';
import { inflateSync } from 'node:zlib';

/** El PDF más pequeño que vale: páginas en blanco. */
export function pdf(paginas: number): Buffer {
  const ids = Array.from({ length: paginas }, (_, i) => i + 3);
  const objetos = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${ids.map((n) => `${n} 0 R`).join(' ')}] /Count ${paginas} >>`,
    ...ids.map(() => '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] >>'),
  ];
  let texto = '%PDF-1.4\n';
  const lugares = objetos.map((o, i) => { const l = texto.length; texto += `${i + 1} 0 obj\n${o}\nendobj\n`; return l; });
  const tabla = texto.length;
  texto += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n${lugares.map((l) => `${String(l).padStart(10, '0')} 00000 n \n`).join('')}`;
  return Buffer.from(`${texto}trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${tabla}\n%%EOF\n`, 'latin1');
}

/** Cuenta las páginas, también cuando los objetos vienen comprimidos. */
export async function paginasDe(ruta: string): Promise<number> {
  const crudo = await readFile(ruta);
  let texto = crudo.toString('latin1');
  for (const m of texto.matchAll(/stream\r?\n/g)) {
    try { texto += inflateSync(crudo.subarray(m.index + m[0].length)).toString('latin1'); } catch { /* no era un flujo comprimido */ }
  }
  return (texto.match(/\/Type\s*\/Page(?![a-zA-Z])/g) ?? []).length;
}
