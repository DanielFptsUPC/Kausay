// Grabación de voz para el asistente. Gemini no entiende el formato del navegador (WebM/MP4), así que el audio
// se convierte aquí a WAV mono de 16 kHz: ~2 MB por minuto, dentro del límite del servidor.
export const MAX_SECONDS = 60;
export const MIN_SECONDS = 0.6;
const RATE = 16000;

export class AudioError extends Error {}

export const canRecord = (): boolean => typeof MediaRecorder !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);

// WAV PCM de 16 bits con cabecera RIFF.
export function encodeWav(samples: Float32Array, rate = RATE): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(44 + samples.length * 2);
  const view = new DataView(bytes.buffer);
  const text = (offset: number, value: string) => { for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i)); };
  text(0, 'RIFF'); view.setUint32(4, 36 + samples.length * 2, true); text(8, 'WAVE'); text(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  text(36, 'data'); view.setUint32(40, samples.length * 2, true);
  samples.forEach((sample, i) => {
    const clipped = Math.max(-1, Math.min(1, sample));
    view.setInt16(44 + i * 2, clipped < 0 ? clipped * 0x8000 : clipped * 0x7fff, true);
  });
  return bytes;
}

export function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

async function toMono16k(blob: Blob): Promise<Float32Array> {
  const context = new AudioContext();
  try {
    const decoded = await context.decodeAudioData(await blob.arrayBuffer());
    const offline = new OfflineAudioContext(1, Math.max(1, Math.ceil(decoded.duration * RATE)), RATE);
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start();
    return (await offline.startRendering()).getChannelData(0);
  } finally {
    void context.close();
  }
}

export interface Recording {
  /** Termina la grabación y devuelve el WAV en base64. */
  stop(): Promise<{ data: string; seconds: number }>;
  cancel(): void;
}

export async function startRecording(): Promise<Recording> {
  if (!canRecord()) throw new AudioError('Tu navegador no puede grabar audio. Escribe tu pregunta.');
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  } catch (error) {
    const name = (error as DOMException).name;
    throw new AudioError(name === 'NotFoundError' ? 'No encontré un micrófono. Escribe tu pregunta.' : 'Permite el micrófono para enviar audio, o escribe tu pregunta.');
  }
  const recorder = new MediaRecorder(stream);
  const chunks: Blob[] = [];
  const startedAt = Date.now();
  recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
  const release = () => stream.getTracks().forEach(track => track.stop());
  recorder.start();
  return {
    stop: () => new Promise((resolve, reject) => {
      recorder.onstop = async () => {
        release();
        const seconds = (Date.now() - startedAt) / 1000;
        if (seconds < MIN_SECONDS) return reject(new AudioError('El audio es muy corto.'));
        try {
          const samples = await toMono16k(new Blob(chunks, { type: recorder.mimeType }));
          resolve({ data: toBase64(encodeWav(samples)), seconds: Math.min(seconds, MAX_SECONDS) });
        } catch { reject(new AudioError('No pude leer el audio. Intenta de nuevo.')); }
      };
      if (recorder.state === 'inactive') recorder.onstop(new Event('stop')); else recorder.stop();
    }),
    cancel: () => { recorder.onstop = null; if (recorder.state !== 'inactive') recorder.stop(); release(); }
  };
}
