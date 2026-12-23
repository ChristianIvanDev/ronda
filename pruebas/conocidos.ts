/**
 * Problemas reales que ya se conocen y siguen publicados, por aplicación: `tasa: ['desborde']`. La prueba falla si aparece uno nuevo
 * y también, en una ronda completa, si uno de estos ya no aparece: así la lista solo puede encogerse.
 */
export const CONOCIDOS: Record<string, string[]> = {};

/** Los que solo se ven en Firefox, como 'fraccion: a11y:color-contrast'. Una ronda sin él no puede saber si ya se arreglaron. */
export const SOLO_EN_FIREFOX: string[] = [];
