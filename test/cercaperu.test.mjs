import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { collectionPoints, fetchCollectionPoints } from '../cercaperu.mjs';
import { DISTRICTS } from './fixture-edition.mjs';

const ficha = (extra = {}, acopio = {}) => ({
  id: 'onsmxiy', tipo: 'acopio', estado: 'activo', verificadoPorCercaPeru: false, titulo: 'Powerhouse', coordinador: 'Nombre Apellido', telefono: '987654321',
  ubicacion: { depId: '20', provId: '2001', distId: '200101', direccion: 'Calle las gardenias Mz B', referencia: 'A cuatro casas del Ajicito', lat: -5.15, lon: -80.65 },
  actualizadoEn: '2026-12-06T22:07:54.102Z',
  acopio: { nombrePunto: 'Powerhouse', horario: '9 am a 4 pm', recibe: ['Agua embotellada', 'Pañales'], recibeDetalle: 'Yape al 987654321', hasta: '2026-12-18', ...acopio },
  ...extra
});
const RAW = { fichas: [
  ficha(),
  ficha({ id: 'lima123', ubicacion: { distId: '150131', direccion: 'San Isidro' } }),
  ficha({ id: 'recurso1', tipo: 'recurso' }),
  ficha({ id: 'cerrado1', estado: 'cerrado' }),
  ficha({ id: 'vencido1' }, { hasta: '2026-12-01' }),
  ficha({ id: 'tumbes1', verificadoPorCercaPeru: true, ubicacion: { distId: '240101', direccion: 'Av. Tumbes' } }, { nombrePunto: '', hasta: null }),
  ficha({ id: '<script>' }),
  null
] };

test('publica solo acopios activos de Piura y Tumbes, sin contacto ni texto libre', () => {
  const points = collectionPoints(RAW, DISTRICTS, '2026-12-11');
  assert.deepEqual(points.map(p => p.id), ['onsmxiy', 'tumbes1']);
  assert.deepEqual(points[0], {
    id: 'onsmxiy', distrito: '200101', nombre: 'Powerhouse', verificado: false, direccion: 'Calle las gardenias Mz B', referencia: 'A cuatro casas del Ajicito',
    horario: '9 am a 4 pm', recibe: ['Agua embotellada', 'Pañales'], hasta: '2026-12-18', actualizado: '2026-12-06T22:07:54.102Z', enlace: 'https://cercaperu.com/ayuda/piura'
  });
  assert.doesNotMatch(JSON.stringify(points), /987654321|Nombre Apellido|Yape/);
  assert.equal(points[1].nombre, 'Powerhouse');
  assert.equal(points[1].verificado, true);
  assert.equal(points[1].enlace, 'https://cercaperu.com/ayuda/tumbes');
  assert.deepEqual(collectionPoints(RAW, DISTRICTS, '2026-12-19').map(p => p.id), ['tumbes1']);
  assert.deepEqual(collectionPoints({ fichas: 'x' }, DISTRICTS, '2026-12-11'), []);
});

test('guarda la consulta y, si CercaPerú no responde, usa la copia de las últimas 24 horas', async () => {
  const folder = await mkdtemp(path.join(os.tmpdir(), 'kausay-cercaperu-'));
  const cachePath = path.join(folder, 'cercaperu-cache.json');
  try {
    const ok = async () => ({ ok: true, text: async () => JSON.stringify(RAW) });
    const down = async () => { throw Error('fetch failed'); };
    const first = await fetchCollectionPoints({ districts: DISTRICTS, cachePath, fetchImpl: ok, now: () => new Date('2026-12-11T15:00:00Z') });
    assert.equal(first.estado, 'ok');
    assert.equal(first.puntos.length, 2);
    const copy = await fetchCollectionPoints({ districts: DISTRICTS, cachePath, fetchImpl: down, now: () => new Date('2026-12-12T10:00:00Z') });
    assert.equal(copy.estado, 'copia');
    assert.equal(copy.consultadoEn, '2026-12-11T15:00:00.000Z');
    assert.equal(copy.puntos.length, 2);
    const late = await fetchCollectionPoints({ districts: DISTRICTS, cachePath, fetchImpl: down, now: () => new Date('2026-12-12T16:00:00Z') });
    assert.deepEqual([late.estado, late.puntos], ['error', []]);
    const refused = await fetchCollectionPoints({ districts: DISTRICTS, cachePath: path.join(folder, 'otra.json'), fetchImpl: async () => ({ ok: false, status: 503 }) });
    assert.deepEqual([refused.estado, refused.error], ['error', 'CercaPerú respondió HTTP 503.']);
    await writeFile(path.join(folder, 'roto.json'), '{');
    const broken = await fetchCollectionPoints({ districts: DISTRICTS, cachePath: path.join(folder, 'roto.json'), fetchImpl: async () => ({ ok: true, text: async () => '<html>' }) });
    assert.equal(broken.estado, 'error');
  } finally { await rm(folder, { recursive: true, force: true }); }
});
