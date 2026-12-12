// Edición de prueba con la forma real de edicion.json: avisos de SENAMHI con nivel por distrito y estaciones de ríos.
export const NOW = Date.parse('2026-12-10T15:00:00-05:00');
export const CHECKED = '2026-12-10T14:50:00-05:00';

export const DISTRICTS = [
  { id: '200101', name: 'Piura', province: 'Piura', department: 'Piura', center: [-5.08, -80.66] },
  { id: '200104', name: 'Castilla', province: 'Piura', department: 'Piura', center: [-5.2, -80.6] },
  { id: '200114', name: 'Tambo Grande', province: 'Piura', department: 'Piura', center: [-4.93, -80.34] },
  { id: '240101', name: 'Tumbes', province: 'Tumbes', department: 'Tumbes', center: [-3.55, -80.42] }
];

const day = (date, districts, description) => ({
  date, start: date + 'T00:00:00-05:00', end: date + 'T23:59:00-05:00', description,
  maxLevel: { code: 4, name: 'Extrema' }, areas: [{ id: '20', name: 'Piura', provinces: [{ code: '2001', name: 'PIURA' }] }], districts
});

export const AVISOS = {
  status: 'ok', stale: false, lastSuccessAt: CHECKED, lastIndexAt: CHECKED, failures: [],
  items: [{
    id: '29437', number: 506, sourceUrl: 'https://www.senamhi.gob.pe/?p=aviso-detalle&id=29437', maxLevel: { code: 4, name: 'Extrema' },
    legends: [{ code: 3, name: 'Fuerte', advice: 'Tome precauciones.' }, { code: 4, name: 'Extrema', advice: 'Sea extremadamente precavido.' }],
    days: [
      day('2026-12-10', { 200101: 4, 200104: 3, 200114: 3 }, 'El jueves 10 de diciembre, se prevén acumulados de lluvia entre 12 y 100 mm/día en la costa norte.'),
      day('2026-12-11', { 200101: 3, 200104: 3 }, 'El viernes 11 de diciembre, se prevén acumulados de lluvia entre 10 y 60 mm/día en la costa norte.')
    ]
  }]
};

const station = (code, name, river, value, extra = {}) => ({
  code, name, river, lat: -5, lon: -80.5, variable: 'FLOW', unit: 'm3/s', value, time: '2026-12-10T19:00:00.000Z',
  trend: 'up', level: 0, stale: false, warning: null, ...extra
});

export const RIOS = {
  status: 'ok', stale: false, lastSuccessAt: CHECKED, warnings: [],
  stations: [
    station('47E0B1DE', 'Tambogrande', 'Río Piura', 767.67, { level: 3 }),
    station('47E0522C', 'Puente Ñacara', 'Río Piura', 728),
    station('230602', 'Pte. Simón Rodríguez', 'Río Chira', 1269.47, { level: 3 }),
    station('4724A3F6', 'Salitral', 'Río Piura', 5.42, { variable: 'LEVEL', unit: 'm', trend: 'flat' }),
    station('47E0A2B8', 'El Ciruelo', 'Río Chira', 169)
  ]
};

export const EDITION = { avisos: AVISOS, rios: RIOS, estado: { generatedAt: CHECKED } };
