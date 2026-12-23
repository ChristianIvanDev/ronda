import { mkdirSync, writeFileSync } from 'node:fs';
import type { FullConfig, Reporter, Suite, TestCase, TestResult } from '@playwright/test/reporter';
import { APLICACIONES } from '../aplicaciones.ts';
import { CONOCIDOS, SOLO_EN_FIREFOX } from './conocidos.ts';

const DESTINO = 'informe/public/datos';

/** Junta los resultados en un archivo que lee la página del informe. */
export default class Informe implements Reporter {
  private readonly pruebas: { tipo?: string; app?: string; hallazgos?: { regla: string }[]; [mas: string]: unknown }[] = [];
  private esperadas = 0;
  private pantallas = 0;
  private inicio = 0;

  onBegin(_: FullConfig, todo: Suite) {
    this.esperadas = todo.allTests().filter((t) => t.location.file.includes('basicas')).length;
    this.pantallas = todo.suites.length;
    this.inicio = Date.now();
    mkdirSync(DESTINO, { recursive: true });
  }

  onTestEnd(prueba: TestCase, r: TestResult) {
    // Solo cuenta el último intento; que hubo otro queda anotado.
    if (r.status !== 'passed' && r.retry < prueba.retries) return;
    const archivo = prueba.location.file.replaceAll('\\', '/');
    const tipo = /basicas|sabotajes|recorridos/.exec(archivo)?.[0];
    const donde = prueba.parent.project()!.name;
    const dato = r.attachments.find((a) => a.name === 'ronda')?.body;
    const fotos = r.attachments.filter((a) => a.name.startsWith('foto') && a.body).map((a, i) => {
      const nombre = `${[tipo, prueba.title, donde, i].join('-').normalize('NFD').replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase()}.jpg`;
      writeFileSync(`${DESTINO}/${nombre}`, a.body!);
      return nombre;
    });
    this.pruebas.push({ tipo, titulo: prueba.title, donde, paso: r.status === 'passed', intentos: r.retry + 1, ms: r.duration, fotos, ...(dato && JSON.parse(dato.toString())) });
  }

  async onEnd() {
    writeFileSync(`${DESTINO}/resultados.json`, JSON.stringify({
      fecha: new Date().toISOString(), ms: Date.now() - this.inicio, conocidos: CONOCIDOS, aplicaciones: APLICACIONES, pruebas: this.pruebas,
    }));
    return this.arreglados();
  }

  /** Un problema conocido que ya nadie ve debe salir de la lista. Solo se puede saber si la ronda fue completa. */
  private arreglados() {
    const vistas = this.pruebas.filter((p) => p.tipo === 'basicas' && p.hallazgos);
    if (this.pantallas < 3 || this.esperadas !== APLICACIONES.length * 3 && this.esperadas !== APLICACIONES.length * 4 || vistas.length !== this.esperadas) return undefined;
    const sobran = Object.entries(CONOCIDOS).flatMap(([app, reglas]) =>
      reglas.filter((r) => !vistas.some((p) => p.app === app && p.hallazgos!.some((h) => h.regla === r))).map((r) => `${app}: ${r}`))
      .filter((s) => this.pantallas === 4 || !SOLO_EN_FIREFOX.includes(s));
    if (!sobran.length) return undefined;
    console.error(`\nEstos problemas ya no aparecen; quítalos de pruebas/conocidos.ts:\n  ${sobran.join('\n  ')}`);
    return { status: 'failed' as const };
  }
}
