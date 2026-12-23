import '@fontsource-variable/instrument-sans';
import './estilo.css';

type Hallazgo = { regla: string; detalle: string };
type Prueba = { tipo: string; titulo: string; donde: string; paso: boolean; intentos: number; ms: number; fotos: string[]; app?: string; peso?: number; hallazgos?: Hallazgo[] };
type Datos = { fecha: string; ms: number; conocidos: Record<string, string[]>; aplicaciones: { id: string; nombre: string; peso: number }[]; pruebas: Prueba[] };

const crear = <K extends keyof HTMLElementTagNameMap>(que: K, clase = '', ...dentro: (Node | string)[]) => {
  const e = document.createElement(que);
  if (clase) e.className = clase;
  e.append(...dentro);
  return e;
};
const contar = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

const NOMBRES: Record<string, string> = {
  'a11y:color-contrast': 'Letra con poco contraste',
  'a11y:scrollable-region-focusable': 'Una tabla que se desliza no se alcanza con el teclado',
  'a11y:label-content-name-mismatch': 'El nombre para lectores de pantalla no contiene el texto visible',
  'a11y:label': 'Campos sin nombre para lectores de pantalla',
  'a11y:select-name': 'Lista desplegable sin nombre',
  'a11y:target-size': 'Botones demasiado pequeños para el dedo',
  'a11y:aria-prohibited-attr': 'Etiqueta de accesibilidad donde no se permite',
  'a11y:aria-allowed-attr': 'Atributo de accesibilidad que no corresponde',
  desborde: 'La página se sale de la pantalla',
  teclado: 'No se nota dónde está el foco del teclado',
  error: 'Error en la página', terceros: 'Pide algo a otro sitio', peso: 'Descarga más de lo permitido',
  aviso: 'El aviso no se comporta como debe', seguridad: 'Política de seguridad', documento: 'Datos de la página', 'no abre': 'No abre',
};
const enPalabras = (regla: string) => NOMBRES[regla] ?? regla.replace('a11y:', 'Accesibilidad: ');

function pintar(d: Datos) {
  const main = document.querySelector('main')!;
  const basicas = d.pruebas.filter((p) => p.tipo === 'basicas');
  const recorridos = d.pruebas.filter((p) => p.tipo === 'recorridos');
  const sabotajes = d.pruebas.filter((p) => p.tipo === 'sabotajes');
  const pantallas = [...new Set(basicas.map((p) => p.donde))];
  const conocido = (p: Prueba, h: Hallazgo) => (d.conocidos[p.app ?? ''] ?? []).includes(h.regla);

  const filas = d.aplicaciones.map((a) => {
    const suyas = basicas.filter((p) => p.titulo === a.nombre);
    const hallazgos = suyas.flatMap((p) => (p.hallazgos ?? []).map((h) => ({ ...h, donde: p.donde, nuevo: !conocido(p, h) })));
    const rota = suyas.some((p) => !p.paso) || recorridos.some((p) => p.titulo.startsWith(`${a.nombre}:`) && !p.paso);
    return { a, suyas, hallazgos, estado: rota ? 'falla' : hallazgos.length ? 'pendiente' : 'bien' } as const;
  });
  const cuantas = (e: string) => filas.filter((f) => f.estado === e).length;

  const titulo = cuantas('falla')
    ? `${contar(cuantas('falla'), 'aplicación falla', 'aplicaciones fallan')} hoy`
    : `Las ${filas.length} aplicaciones funcionan`;
  main.append(
    crear('h1', '', titulo),
    crear('p', 'entrada', `Esta ronda las abrió en ${pantallas.length} navegadores, usó ${new Set(recorridos.map((r) => r.titulo)).size} de ellas como lo haría una persona y anotó lo que falta. ${
      cuantas('pendiente') ? `${contar(cuantas('pendiente'), 'tiene', 'tienen')} algún problema conocido sin arreglar.` : 'No quedan problemas conocidos sin arreglar.'}`),
    crear('p', 'fecha', `${new Date(d.fecha).toLocaleString('es-MX', { dateStyle: 'long', timeStyle: 'short' })} · tardó ${Math.round(d.ms / 1000)} segundos`),
  );

  const lista = crear('ul', 'filas');
  const filtros = crear('div', 'filtros');
  filtros.setAttribute('role', 'group');
  filtros.setAttribute('aria-label', 'Mostrar');
  const opciones: [string, string, number][] = [['todas', 'Todas', filas.length], ['falla', 'Fallan', cuantas('falla')], ['pendiente', 'Con pendientes', cuantas('pendiente')], ['bien', 'Sin problemas', cuantas('bien')]];
  for (const [clave, texto, n] of opciones) {
    const b = crear('button', '', `${texto} `, crear('b', '', String(n)));
    b.type = 'button';
    b.setAttribute('aria-pressed', String(clave === 'todas'));
    b.onclick = () => {
      filtros.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      lista.querySelectorAll<HTMLElement>(':scope > li').forEach((li) => { li.hidden = clave !== 'todas' && li.dataset.estado !== clave; });
    };
    filtros.append(b);
  }
  main.append(crear('h2', '', 'Aplicación por aplicación'), filtros, lista);

  for (const f of filas) {
    const resumen = crear('summary', '',
      crear('span', `sello ${f.estado}`, { bien: 'Bien', pendiente: 'Pendiente', falla: 'Falla' }[f.estado]),
      crear('span', 'nombre', f.a.nombre),
      crear('span', 'nota', f.hallazgos.length ? contar(new Set(f.hallazgos.map((h) => h.regla)).size, 'problema', 'problemas') : ''));
    const cuerpo = crear('div', 'detalle');
    const porRegla = Map.groupBy(f.hallazgos, (h) => h.regla);
    if (porRegla.size) {
      const ul = crear('ul', 'hallazgos');
      for (const [regla, hs] of porRegla) {
        ul.append(crear('li', hs.some((h) => h.nuevo) ? 'nuevo' : '', crear('strong', '', enPalabras(regla)), ` ${[...new Set(hs.map((h) => h.donde))].join(', ')}`, crear('code', '', hs[0]!.detalle)));
      }
      cuerpo.append(ul);
    } else cuerpo.append(crear('p', '', 'Abre sin errores, no pide nada a terceros, cabe en la pantalla, se puede usar con teclado y no tiene problemas de accesibilidad que una máquina pueda ver.'));
    const suyos = recorridos.filter((r) => r.titulo.startsWith(`${f.a.nombre}:`));
    if (suyos.length) cuerpo.append(crear('p', '', crear('strong', '', suyos.every((r) => r.paso) ? 'Recorrido correcto: ' : 'Recorrido con fallas: '), suyos[0]!.titulo.split(': ')[1]!, '.'));
    const peso = f.suyas.find((p) => p.peso)?.peso;
    if (peso) cuerpo.append(crear('p', '', `Descarga ${peso.toLocaleString('es-MX')} KB al abrir; su límite es ${f.a.peso.toLocaleString('es-MX')}.`));
    const fotos = crear('div', 'fotos');
    const enlace = crear('a', '', `Abrir ${f.a.nombre}`);
    enlace.href = `https://christianivandev.github.io/${f.a.id}/`;
    cuerpo.append(fotos, crear('p', '', enlace));
    const caja = crear('details', '', resumen, cuerpo);
    // Las fotos se piden solo al abrir la ficha.
    caja.addEventListener('toggle', () => {
      if (!caja.open || fotos.childElementCount) return;
      for (const p of f.suyas) for (const foto of p.fotos) {
        const img = crear('img');
        img.src = `./datos/${foto}`;
        img.alt = `${f.a.nombre} en ${p.donde}`;
        fotos.append(crear('figure', '', img, crear('figcaption', '', p.donde)));
      }
    });
    const li = crear('li', '', caja);
    li.dataset.estado = f.estado;
    lista.append(li);
  }

  if (sabotajes.length) {
    const ul = crear('ul', 'sabotajes');
    for (const s of sabotajes) ul.append(crear('li', s.paso ? 'bien' : 'falla', s.titulo.replace('Se da cuenta: ', '')));
    const bien = sabotajes.filter((s) => s.paso).length;
    main.append(
      crear('h2', '', '¿Y quién revisa a la ronda?'),
      crear('p', '', `Una prueba que nunca falla no sirve. Por eso, en cada ronda se descompone a propósito una aplicación dentro del navegador y se comprueba que la ronda lo note. Esta vez pasaron ${bien} de ${sabotajes.length}.`),
      ul);
  }
}

const aviso = document.querySelector<HTMLDialogElement>('#aviso')!;
const main = document.querySelector('main')!;
const casilla = document.querySelector<HTMLInputElement>('#casilla')!;
const aceptar = document.querySelector<HTMLButtonElement>('#aceptar')!;
const CLAVE = 'ronda:aviso';
const aceptado = () => { try { return localStorage.getItem(CLAVE) === '1'; } catch { return false; } };
const pedir = () => { main.inert = true; casilla.checked = false; aceptar.disabled = true; aviso.showModal(); };
casilla.onchange = () => { aceptar.disabled = !casilla.checked; };
aviso.oncancel = (e) => e.preventDefault();
aceptar.onclick = () => { try { localStorage.setItem(CLAVE, '1'); } catch { /* sin almacenamiento, se pide cada vez */ } main.inert = false; aviso.close(); };
document.querySelector<HTMLButtonElement>('#ver-aviso')!.onclick = pedir;
if (!aceptado()) pedir();

fetch('./datos/resultados.json').then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Datos>; }).then(pintar)
  .catch(() => main.append(crear('h1', '', 'Todavía no hay informe'), crear('p', '', 'Corre «npm test» para hacer la primera ronda.')));
