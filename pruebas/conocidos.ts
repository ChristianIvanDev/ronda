/**
 * Problemas reales que ya se conocen y siguen publicados. La prueba falla si aparece uno nuevo
 * y también, en una ronda completa, si uno de estos ya no aparece: así la lista solo puede encogerse.
 */
export const CONOCIDOS: Record<string, string[]> = {
  franja: ['a11y:color-contrast'],
  sinnube: ['a11y:color-contrast'],
  lupa: ['a11y:color-contrast', 'a11y:scrollable-region-focusable', 'a11y:select-name', 'teclado'],
  arancel: ['a11y:color-contrast'],
  tronco: ['a11y:aria-prohibited-attr'],
  tasa: ['a11y:scrollable-region-focusable', 'desborde'],
  estiba: ['a11y:color-contrast'],
  origen: ['a11y:scrollable-region-focusable'],
  costeo: ['a11y:label-content-name-mismatch', 'a11y:scrollable-region-focusable'],
  retorno: ['a11y:aria-allowed-attr', 'a11y:scrollable-region-focusable'],
  concilia: ['a11y:scrollable-region-focusable'],
  activo: ['a11y:scrollable-region-focusable', 'a11y:target-size'],
  esquema: ['a11y:label-content-name-mismatch'],
  demora: ['a11y:label'],
  turno: ['a11y:label-content-name-mismatch'],
  fraccion: ['a11y:color-contrast'],
};

/** Solo se ven en Firefox: una ronda sin él no puede saber si ya se arreglaron. */
export const SOLO_EN_FIREFOX = ['fraccion: a11y:color-contrast'];
