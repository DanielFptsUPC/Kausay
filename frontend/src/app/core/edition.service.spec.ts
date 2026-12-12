import { TestBed } from '@angular/core/testing';
import { EditionService } from './edition.service';

const DISTRICTS = [
  { id: '200101', name: 'Piura', province: 'Piura', department: 'Piura', center: [-5.19, -80.63], box: [-80.7, -5.3, -80.5, -5.1] },
  { id: '200104', name: 'Castilla', province: 'Piura', department: 'Piura', center: [-5.2, -80.6], box: [-80.7, -5.3, -80.5, -5.1] },
  { id: '240101', name: 'Tumbes', province: 'Tumbes', department: 'Tumbes', center: [-3.57, -80.45], box: [-80.5, -3.6, -80.4, -3.5] }
];
const HOUR = 3600 * 1000;

function stubNetwork(edition: unknown) {
  const files: Record<string, unknown> = {
    'data/v1/distritos.json': DISTRICTS,
    'data/v1/edicion.json': edition,
    'data/v1/antecedentes.json': {},
    'data/v1/ayuda.json': { puntos: [] }
  };
  vi.stubGlobal('fetch', vi.fn(async (url: string) => (url in files ? new Response(JSON.stringify(files[url])) : new Response('', { status: 404 }))));
}

describe('EditionService', () => {
  beforeEach(() => { localStorage.clear(); history.replaceState(null, '', '/'); });
  afterEach(() => vi.unstubAllGlobals());

  it('agrupa los distritos por departamento y provincia y recuerda el elegido', async () => {
    stubNetwork({ avisos: { status: 'ok', items: [], lastSuccessAt: new Date().toISOString() }, rios: { stations: [] } });
    const service = TestBed.inject(EditionService);
    await service.init();
    expect(service.groups().map(g => g.label)).toEqual(['Piura · Piura', 'Tumbes · Tumbes']);
    expect(service.groups()[0].districts.map(d => d.name)).toEqual(['Castilla', 'Piura']);
    service.pick('240101');
    expect(service.district()?.name).toBe('Tumbes');
    expect(localStorage.getItem('kausay.district')).toBe('240101');
    expect(location.search).toBe('?d=240101');
  });

  it('con una consulta reciente y sin avisos dice «Sin aviso» y no marca incertidumbre', async () => {
    stubNetwork({ avisos: { status: 'ok', items: [], lastSuccessAt: new Date().toISOString() }, rios: { stations: [] } });
    const service = TestBed.inject(EditionService);
    await service.init();
    expect(service.ready()).toBe(true);
    expect(service.uncertain()).toBe(false);
    expect(service.today()?.level).toBe(0);
  });

  it('con una copia vieja no afirma que no hay aviso', async () => {
    stubNetwork({ avisos: { status: 'ok', items: [], lastSuccessAt: new Date(Date.now() - 3 * HOUR).toISOString() }, rios: { stations: [] } });
    const service = TestBed.inject(EditionService);
    await service.init();
    expect(service.old()).toBe(true);
    expect(service.uncertain()).toBe(true);
    expect(service.statusText()).toMatch(/^Sin actualizar desde/);
  });

  it('si la edición no responde marca los datos como sin actualizar', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => (url.endsWith('distritos.json') ? new Response(JSON.stringify(DISTRICTS)) : new Response('', { status: 500 }))));
    const service = TestBed.inject(EditionService);
    await service.init();
    expect(service.avisos().status).toBe('error');
    expect(service.uncertain()).toBe(true);
  });
});
