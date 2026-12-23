export type Aplicacion = {
  id: string;
  nombre: string;
  /** Si pide aceptar un aviso antes de usarse. */
  aviso: boolean;
  /** Lo máximo que puede descargar al abrir, en KB. Se fijó un tercio arriba de lo medido el 23 de diciembre de 2026. */
  peso: number;
};

const app = (id: string, nombre: string, peso: number, aviso = true): Aplicacion => ({ id, nombre, aviso, peso });

export const APLICACIONES: Aplicacion[] = [
  app('franja', 'Franja', 140, false),
  app('sinnube', 'Sinnube', 370),
  app('lupa', 'Lupa', 330, false),
  app('arancel', 'Arancel', 200),
  app('tronco', 'Tronco', 160, false),
  app('malla', 'Malla', 400, false),
  app('folio', 'Folio', 160),
  app('tasa', 'Tasa', 200),
  app('fraccion', 'Fracción', 200),
  app('estiba', 'Estiba', 330),
  app('anual', 'Anual', 200),
  app('glosa', 'Glosa', 160),
  app('origen', 'Origen', 330),
  app('costeo', 'Costeo', 200),
  app('retorno', 'Retorno', 200),
  app('concilia', 'Concilia', 240),
  app('activo', 'Activo', 140),
  app('esquema', 'Esquema', 180),
  app('porte', 'Porte', 200),
  app('demora', 'Demora', 200),
  app('migra', 'Migra', 200),
  app('finiquito', 'Finiquito', 200),
  app('turno', 'Turno', 7400),
  app('pacto', 'Pacto', 200),
  app('balanza', 'Balanza', 500),
  app('rastro', 'Rastro', 170),
  app('buzon', 'Buzón', 13000),
  app('dique', 'Dique', 1900),
  app('llave', 'Llave', 11000),
  app('ruta', 'Ruta', 750),
];

export const SITIO = process.env.RONDA_SITIO ?? 'https://christianivandev.github.io';
export const direccion = (id: string) => `${SITIO}/${id}/`;
