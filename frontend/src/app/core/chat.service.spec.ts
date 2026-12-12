import { TestBed } from '@angular/core/testing';
import { ChatService } from './chat.service';
import { EditionService } from './edition.service';

const DISTRICTS = [
  { id: '200101', name: 'Piura', province: 'Piura', department: 'Piura', center: [-5.19, -80.63], box: [-80.7, -5.3, -80.5, -5.1] },
  { id: '240101', name: 'Tumbes', province: 'Tumbes', department: 'Tumbes', center: [-3.57, -80.45], box: [-80.5, -3.6, -80.4, -3.5] }
];
const DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date());
const EDITION = {
  avisos: {
    status: 'ok', stale: false, lastSuccessAt: new Date().toISOString(), lastIndexAt: new Date().toISOString(), failures: [],
    items: [{
      id: '1', number: 510, sourceUrl: 'https://example.test', legends: [{ code: 4, advice: 'Evite desplazarse.' }],
      days: [{ date: DAY, start: DAY + 'T00:00:00-05:00', end: DAY + 'T23:59:59-05:00', description: 'Lluvia', maxLevel: { code: 4 }, areas: [], districts: { '200101': 4 } }]
    }]
  },
  rios: { stations: [] }
};

function stubFetch(chat: (body: unknown) => Response | Promise<Response> | never) {
  const files: Record<string, unknown> = { 'data/v1/distritos.json': DISTRICTS, 'data/v1/edicion.json': EDITION, 'data/v1/antecedentes.json': {}, 'data/v1/ayuda.json': { puntos: [] } };
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (url === 'api/chat') return chat(JSON.parse(String(init?.body)));
    return url in files ? new Response(JSON.stringify(files[url])) : new Response('', { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}
const online = (value: boolean) => vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(value);

describe('ChatService', () => {
  beforeEach(() => { localStorage.clear(); history.replaceState(null, '', '/'); });
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  async function start() {
    await TestBed.inject(EditionService).init();
    return TestBed.inject(ChatService);
  }
  const last = (chat: ChatService) => chat.messages().at(-1)!;

  it('con internet muestra la respuesta del servidor y de dónde salió', async () => {
    online(true);
    const fetchMock = stubFetch(() => new Response(JSON.stringify({ respuesta: 'Lluvia extrema en Piura.', origen: 'en_vivo', actualizado: EDITION.avisos.lastSuccessAt, modelo: 'm' })));
    const chat = await start();
    await chat.ask('cual es el pronostico de piura hoy');
    const call = fetchMock.mock.calls.find(([url]) => url === 'api/chat')!;
    expect(JSON.parse(String(call[1]?.body))).toMatchObject({ texto: 'cual es el pronostico de piura hoy', distrito: '200101' });
    expect(last(chat)).toMatchObject({ role: 'bot', text: 'Lluvia extrema en Piura.', origin: 'en_vivo', ai: true });
    expect(chat.busy()).toBe(false);
  });

  it('sin internet responde con los datos guardados de la página y no llama al servidor', async () => {
    online(false);
    const fetchMock = stubFetch(() => { throw Error('no debe llamarse'); });
    const chat = await start();
    await chat.ask('cual es el pronostico de piura hoy');
    expect(fetchMock.mock.calls.some(([url]) => url === 'api/chat')).toBe(false);
    expect(last(chat).origin).toBe('sin_conexion');
    expect(last(chat).text).toContain('lluvia extrema');
    expect(last(chat).text).toContain('Evite desplazarse.');
  });

  it('si el servidor falla, contesta con lo guardado', async () => {
    online(true);
    stubFetch(() => new Response('', { status: 503 }));
    const chat = await start();
    await chat.ask('lluvia en tumbes');
    expect(last(chat)).toMatchObject({ origin: 'guardado' });
    expect(last(chat).text).toContain('Tumbes');
  });

  it('el audio llega al servidor y la transcripción reemplaza la etiqueta; sin internet se explica', async () => {
    online(true);
    stubFetch(() => new Response(JSON.stringify({ respuesta: 'Piura: lluvia extrema.', transcripcion: 'pronóstico de piura', origen: 'en_vivo', actualizado: null, modelo: 'm' })));
    const chat = await start();
    await chat.askAudio('UklGRg==', 7);
    const [user, bot] = chat.messages().slice(-2);
    expect(user).toMatchObject({ role: 'user', audio: true, text: 'pronóstico de piura' });
    expect(bot.text).toBe('Piura: lluvia extrema.');
    online(false);
    chat.rejectOfflineAudio();
    expect(last(chat).text).toMatch(/Sin internet no puedo escuchar audios/);
  });

  it('envía lo último que se habló para entender preguntas cortas', async () => {
    online(true);
    const bodies: Record<string, unknown>[] = [];
    stubFetch(body => { bodies.push(body as Record<string, unknown>); return new Response(JSON.stringify({ respuesta: 'Piura: lluvia extrema.', origen: 'en_vivo', actualizado: null })); });
    const chat = await start();
    await chat.ask('pronóstico de piura hoy');
    await chat.ask('y mañana?');
    const welcome = { rol: 'bot', texto: 'Hola, ¿cómo estás? ¿Qué necesitas saber el día de hoy?' };
    expect(bodies[0]['historial']).toEqual([welcome]);
    expect(bodies[1]['historial']).toEqual([welcome, { rol: 'user', texto: 'pronóstico de piura hoy' }, { rol: 'bot', texto: 'Piura: lluvia extrema.' }]);
  });

  it('el historial conserva entera la respuesta anterior, con su pregunta final', async () => {
    online(true);
    const bodies: Record<string, unknown>[] = [];
    const long = 'Piura: lluvia extrema. '.repeat(30) + '¿Quieres ver los ríos cerca?';
    stubFetch(body => { bodies.push(body as Record<string, unknown>); return new Response(JSON.stringify({ respuesta: long, origen: 'en_vivo', actualizado: null })); });
    const chat = await start();
    await chat.ask('pronóstico de piura');
    await chat.ask('sí');
    const turns = bodies[1]['historial'] as { texto: string }[];
    expect(turns.at(-1)!.texto.endsWith('¿Quieres ver los ríos cerca?')).toBe(true);
  });

  it('muestra las respuestas de internet con sus fuentes', async () => {
    online(true);
    stubFetch(() => new Response(JSON.stringify({ respuesta: 'Según internet: es un calentamiento del mar.', fuente: 'internet', fuentes: [{ titulo: 'enfen.imarpe.gob.pe', url: 'https://enfen.imarpe.gob.pe/x' }], origen: 'en_vivo', modelo: 'm' })));
    const chat = await start();
    await chat.ask('qué es el niño costero');
    expect(last(chat)).toMatchObject({ origin: 'internet', sources: [{ titulo: 'enfen.imarpe.gob.pe', url: 'https://enfen.imarpe.gob.pe/x' }] });
  });

  const GREETING = 'Hola, ¿cómo estás? ¿Qué necesitas saber el día de hoy?';

  it('abre con el saludo y los botones; un saludo sin conexión y sin servidor no repite la misma frase', async () => {
    online(false);
    const fetchMock = stubFetch(() => { throw Error('no debe llamarse'); });
    const chat = await start();
    expect(chat.messages()[0]).toMatchObject({ text: GREETING, options: true });
    expect(chat.showOptions()).toBe(true);
    await chat.ask('Hola, ¿cómo estás?');
    expect(fetchMock.mock.calls.some(([url]) => url === 'api/chat')).toBe(false);
    expect(last(chat).text).not.toBe(GREETING); // acaba de decirlo
    expect(last(chat).options).toBe(true);
    expect(chat.showOptions()).toBe(true);
  });

  it('un saludo con pregunta se contesta con los datos y quita los botones', async () => {
    online(false);
    stubFetch(() => { throw Error('no debe llamarse'); });
    const chat = await start();
    await chat.ask('hola, ¿va a llover?');
    expect(last(chat).text).toContain('lluvia extrema');
    expect(last(chat).options).toBe(false);
    expect(chat.showOptions()).toBe(false);
  });

  it('si no entiende, responde la frase exacta y vuelve a mostrar los botones; sin conexión y sin IA', async () => {
    online(false);
    stubFetch(() => { throw Error('no debe llamarse'); });
    const chat = await start();
    await chat.ask('pronóstico de piura hoy');
    expect(chat.showOptions()).toBe(false);
    await chat.ask('dame una receta de ceviche');
    expect(last(chat).text).toMatch(/^No te entiendo tu pregunta, recuerda nosotros respondemos a preguntas relacionadas al Fenómeno del Niño\.\s+En el Norte del Perú\.\s+¿Qué necesitas saber el día de hoy\?$/);
    expect(last(chat).options).toBe(true);
    expect(chat.showOptions()).toBe(true);
  });

  it('los botones Pronóstico de hoy, Estado de los ríos y Teléfonos de emergencia se contestan sin conexión', async () => {
    online(false);
    stubFetch(() => { throw Error('no debe llamarse'); });
    const chat = await start();
    await chat.ask('Pronóstico de hoy');
    expect(last(chat).text).toContain('lluvia extrema');
    await chat.ask('Estado de los ríos');
    expect(last(chat).text).toMatch(/ríos cerca de Piura/i); // este escenario no trae estaciones: lo dice sin inventar
    await chat.ask('Teléfonos de emergencia');
    expect(last(chat).text).toContain('115 · Defensa Civil');
    await chat.ask('Teléfonos de emergencia');
    expect(last(chat).text).not.toContain('115 · Defensa Civil'); // no repite la misma lista seguida
  });

  it('gracias y quién eres también se contestan al instante y no repiten el pronóstico', async () => {
    online(true);
    const fetchMock = stubFetch(() => { throw Error('no debe llamarse'); });
    const chat = await start();
    await chat.ask('gracias');
    expect(last(chat).text).toMatch(/Con gusto/);
    await chat.ask('quién eres');
    expect(last(chat).text).toMatch(/asistente de Kawsay/);
    expect(chat.busy()).toBe(false);
    expect(fetchMock.mock.calls.some(([url]) => url === 'api/chat')).toBe(false);
  });

  it('al abrir el chat de cero muestra el saludo y los botones, aunque ya se haya usado antes; después se quitan', async () => {
    online(true);
    stubFetch(() => new Response(JSON.stringify({ respuesta: 'Piura: lluvia extrema.', origen: 'en_vivo', actualizado: null })));
    const chat = await start();
    expect(chat.messages()).toHaveLength(1);
    expect(chat.showOptions()).toBe(true);
    await chat.ask('pronóstico de piura');
    expect(chat.showOptions()).toBe(false);

    TestBed.resetTestingModule();
    const again = await start();
    expect(again.messages()).toMatchObject([{ text: GREETING, options: true }]);
    expect(again.showOptions()).toBe(true);
  });
  describe('voz', () => {
    const played: string[] = [];
    beforeEach(() => {
      played.length = 0;
      vi.stubGlobal('Audio', class { onended: (() => void) | null = null; onerror: (() => void) | null = null; constructor(public src: string) {} play() { played.push(this.src); return Promise.resolve(); } pause() {} });
      URL.createObjectURL = vi.fn(() => 'blob:voz-' + played.length);
    });
    const WAV = { tipo: 'audio/wav', datos: 'UklGRg==' };

    it('quien habla por audio escucha la respuesta sin pedirla aparte', async () => {
      online(true);
      const fetchMock = stubFetch(() => new Response(JSON.stringify({ respuesta: 'Piura: lluvia extrema.', transcripcion: 'pronóstico de piura', origen: 'en_vivo', modelo: 'm', audio: WAV })));
      const chat = await start();
      await chat.askAudio('UklGRg==', 4);
      expect(played).toEqual(['blob:voz-0']);
      expect(chat.speaking()).toBe(last(chat).id);
      expect(fetchMock.mock.calls.filter(([url]) => url === 'api/chat')).toHaveLength(1);
    });

    it('escuchar una respuesta escrita pide la voz una vez y la repite sin volver a pedirla', async () => {
      online(true);
      const bodies: Record<string, unknown>[] = [];
      stubFetch(body => { bodies.push(body as Record<string, unknown>); return new Response(JSON.stringify('leer' in (body as object) ? { audio: WAV } : { respuesta: 'Piura: lluvia extrema.', origen: 'en_vivo', modelo: 'm' })); });
      const chat = await start();
      await chat.ask('pronóstico de piura hoy');
      const id = last(chat).id;
      await chat.speak(id);
      chat.stopSpeaking();
      await chat.speak(id);
      expect(bodies.filter(b => 'leer' in b)).toEqual([{ leer: 'Piura: lluvia extrema.' }]);
      expect(played).toHaveLength(2);
      chat.stopSpeaking();
      expect(chat.speaking()).toBeNull();
    });
  });
  it('un reporte trae titular y fuentes de internet, y sin conexión avisa si faltan los datos', async () => {
    online(true);
    stubFetch(() => new Response(JSON.stringify({ respuesta: 'Piura suma 710 personas.', titular: 'Piura, lo más golpeado', origen: 'guardado', fuentes: [{ titulo: 'rpp.pe', url: 'https://rpp.pe/x' }], modelo: 'm' })));
    const chat = await start();
    await chat.ask('zona más afectada');
    expect(last(chat)).toMatchObject({ text: 'Piura suma 710 personas.', headline: 'Piura, lo más golpeado', sources: [{ titulo: 'rpp.pe', url: 'https://rpp.pe/x' }] });
    online(false);
    await chat.ask('cuál es la ciudad más afectada hasta la fecha');
    expect(last(chat).text).toContain('Todavía no tengo el balance');
  });
});
