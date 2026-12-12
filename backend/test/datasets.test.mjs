import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv, summarizeEmergencies, summarizeDecrees, summarizeDengue } from '../scripts/import-datasets.mjs';

test('importa antecedentes solo de Piura y Tumbes', () => {
  const sinpad = parseCsv('AÑO;COD. DISTRITO;PELIGRO;FALLECIDOS;DAMNIFICADOS;AFECTADOS;VIVIENDAS DESTRUIDAS;VIVIENDAS AFECTADAS;CARRETERA DESTRUIDA KM ;CARRETERA AFECTADA KM;PUENTE DESTRUIDO;PUENTE AFECTADO\r\n2017;200101;LLUVIA INTENSA;1;10;5;2;3;1,5;2;1;0\r\n2017;200101;INCENDIO URBANO;0;9;0;0;0;0;0;0;0\r\n2017;150101;LLUVIA INTENSA;0;9;0;0;0;0;0;0;0\r\n');
  assert.deepEqual(summarizeEmergencies(sinpad), { 200101: { 2017: { eventos: 1, fallecidos: 1, damnificados: 10, afectados: 5, viviendasDestruidas: 2, viviendasAfectadas: 3, carreteraKm: 3.5, puentes: 1 } } });
  // El archivo 2026 nombra la columna del distrito COD_UBIGEO.
  const s2026 = parseCsv('AÑO;COD_UBIGEO;PELIGRO;FALLECIDOS;DAMNIFICADOS;AFECTADOS;VIVIENDAS DESTRUIDAS;VIVIENDAS AFECTADAS\r\n2026;240101;LLUVIAS INTENSAS;0;0;40;0;2\r\n');
  assert.equal(summarizeEmergencies(s2026)[240101][2026].afectados, 40);
  const ds = parseCsv('UBIGEO,DS_EMERG,FECHA_INICIO,FECHA_FINAL,DESC_BREVE\n240101,DS 001-2023-PCM,20230110,20230310,"Lluvias, ""intensas"""\n');
  assert.deepEqual(summarizeDecrees(ds)['240101'][0], { decreto: 'DS 001-2023-PCM', inicio: '2023-01-10', fin: '2023-03-10', motivo: 'Lluvias, "intensas"' });
  const dengue = summarizeDengue(parseCsv('FECHA_CORTE,UBIGEO,ANO\n20260702,200114,2026\n20260702,200114,2026\n'));
  assert.deepEqual(dengue, { corte: '2026-07-02', casos: { 200114: { 2026: 2 } } });
});

test('resume los antecedentes de un distrito', async () => {
  const { districtHistory } = await import('../../shared/official-domain.mjs');
  const history = {
    emergencias: { 200101: { 2017: { eventos: 3, fallecidos: 0, damnificados: 7629, afectados: 0, viviendasDestruidas: 780, viviendasAfectadas: 0 }, 2025: { eventos: 1, fallecidos: 0, damnificados: 0, afectados: 40, viviendasDestruidas: 0, viviendasAfectadas: 0 } } },
    decretos: { 200101: [{ decreto: 'DS 001-2026-PCM', inicio: '2026-12-01', fin: '2027-01-29', motivo: '' }] },
    dengue: { corte: '2026-07-02', casos: { 200101: { 2025: 10, 2026: 574 } } }
  };
  const lines = districtHistory(history, '200101', Date.parse('2026-12-10T12:00:00-05:00')).map(l => l.text);
  assert.equal(lines.length, 4);
  assert.match(lines[0], /hasta el 29 de enero de 2027 \(DS 001-2026-PCM\)/);
  assert.match(lines[1], /^Peor año por lluvias, 2017: 7[.,\s ]?629 damnificados · 780 viviendas destruidas$/);
  assert.match(lines[2], /^Último registro, 2025: 40 afectados$/);
  assert.match(lines[3], /^Dengue 2026: 574 casos hasta el 2 de julio de 2026$/);
  assert.deepEqual(districtHistory(history, '240101'), []);
});

test('arma el mapa de inundación de Geo Perú para un distrito', async () => {
  const { floodMapUrl } = await import('../../shared/official-domain.mjs');
  const url = new URL(floodMapUrl([-80.7, -5.3, -80.4, -5.1]));
  assert.equal(url.origin + url.pathname, 'https://espacialg.geoperu.gob.pe/geoserver/geoperu/wms');
  assert.equal(url.searchParams.get('layers'), 'peru_inundacion_elnino_group_');
  assert.equal(url.searchParams.get('bbox'), '-80.7240,-5.3240,-80.3760,-5.0760');
  assert.ok(Number(url.searchParams.get('height')) > 400 && Number(url.searchParams.get('height')) < 480);
  assert.equal(floodMapUrl(undefined), null);
  assert.equal(floodMapUrl([-80, -5, -81, -6]), null);
});

