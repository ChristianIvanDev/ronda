# Ronda

Tengo 30 aplicaciones publicadas y no puedo abrirlas todas a mano cada vez que cambio una. Ronda las abre en navegadores reales, las usa, y publica qué funciona, qué falla y qué falta arreglar.

**[Ver el último informe](https://christianivandev.github.io/ronda/)**

![El informe, aplicación por aplicación](docs/demo.png)

## Qué revisa

En cada aplicación, en computadora y en teléfono:

| Revisión | Falla si |
| --- | --- |
| Carga | hay un error en la página, un archivo que no llega o no aparece contenido |
| Privacidad | pide algo a un sitio que no es el suyo |
| Seguridad | no declara política de contenido, o permite scripts incrustados |
| Aviso | no aparece, se salta con Escape o vuelve a pedirse después de aceptarlo |
| Accesibilidad | axe encuentra un problema de WCAG 2.2 A o AA, antes o después del aviso |
| Teclado | con Tab no se llega a nada, o no se nota dónde está el foco |
| Pantalla | la página se sale por la derecha |
| Peso | descarga más de lo que tiene permitido al abrir |

Ocho aplicaciones tienen además un recorrido: calcular un crédito, buscar una fracción arancelaria, unir dos PDF y contar las páginas del archivo descargado. **El resultado esperado sale de la fórmula o de un archivo hecho por la prueba**, no de copiar lo que hoy muestra la pantalla.

## Qué encontró la primera vez

- 15 de las 30 aplicaciones tenían algún problema de accesibilidad o de tamaño. El más repetido: tablas que se deslizan y no se alcanzan con el teclado.
- En Tasa, la sección de comisiones se cerraba mientras escribías si todo quedaba en cero.
- En Folio, el botón de ejemplo no hacía nada sin internet, ni lo decía.
- Firefox encontró dos más: un texto de Fracción quedaba justo por debajo del contraste mínimo al pasar el ratón, y Estiba se quedaba en blanco si el equipo no tenía 3D.

Todo eso se corrigió el mismo día, en 17 aplicaciones.

Los problemas que se encuentran y siguen publicados se anotan en [`pruebas/conocidos.ts`](pruebas/conocidos.ts), hoy vacío. La ronda falla si aparece uno nuevo, y también si uno de la lista ya no aparece: **la lista solo puede encogerse**.

## ¿Y quién revisa a la ronda?

Una prueba que nunca falla no sirve. En cada ronda se descompone a propósito una aplicación, dentro del navegador y sin tocar lo publicado: 14 sabotajes para las revisiones (quitar el título, bajar el contraste, dejar pasar un rastreador) y 4 para los recorridos (años de 360 días, dar por bueno cualquier sello). Los 18 tienen que notarse.

## Usarla

```sh
npm ci
npx playwright install webkit
npm test
npm run informe
```

Usa el Chrome que ya tengas. Una ronda completa tarda unos dos minutos y medio. Para una sola aplicación: `npx playwright test -g Tasa`. Para probar una copia local en vez de lo publicado: `RONDA_SITIO=http://localhost:8080`.

En GitHub Actions corre también en Firefox, con cada cambio y los lunes.

## Límites

- Una herramienta automática encuentra solo una parte de los problemas de accesibilidad. Esto no sustituye probar con un lector de pantalla ni con personas.
- «Safari en teléfono» es el motor de Safari en una pantalla de ese tamaño, no un iPhone.
- 22 aplicaciones no tienen recorrido: se sabe que abren bien, no que calculen bien. Eso lo prueban sus propios repositorios.
- Depende de que GitHub Pages responda. En Actions se da un segundo intento, y el informe guarda cuántos hicieron falta.
- El Firefox de Playwright no arranca en mi Windows, así que ahí solo corre en Actions.

Las razones de cada elección están en [docs/DECISIONES.md](docs/DECISIONES.md).

## In English

Ronda opens every app in my portfolio in real browsers (Playwright: Chrome, Firefox and WebKit, desktop and phone), checks loading, privacy, content security policy, WCAG 2.2 A/AA with axe, keyboard focus, overflow and download budgets, and runs eight end-to-end journeys whose expected results are computed independently. Known problems live in a list that can only shrink. Each run also sabotages a healthy app in 18 ways to prove the checks notice. The results are published as a page.

## Licencia

MIT
