import { encodeWav, toBase64 } from './audio';

describe('audio', () => {
  it('arma un WAV PCM de 16 bits, mono y 16 kHz', () => {
    const bytes = encodeWav(new Float32Array([0, 1, -1, 2]));
    const view = new DataView(bytes.buffer);
    const text = (at: number, n: number) => String.fromCharCode(...bytes.subarray(at, at + n));
    expect([text(0, 4), text(8, 4), text(12, 4), text(36, 4)]).toEqual(['RIFF', 'WAVE', 'fmt ', 'data']);
    expect(view.getUint16(20, true)).toBe(1); // PCM
    expect(view.getUint16(22, true)).toBe(1); // mono
    expect(view.getUint32(24, true)).toBe(16000);
    expect(view.getUint32(40, true)).toBe(8);
    expect(bytes.length).toBe(44 + 8);
    expect([view.getInt16(44, true), view.getInt16(46, true), view.getInt16(48, true), view.getInt16(50, true)]).toEqual([0, 32767, -32768, 32767]);
  });

  it('convierte a base64 audios largos sin desbordar la pila', () => {
    const bytes = new Uint8Array(100000).fill(65);
    expect(atob(toBase64(bytes)).length).toBe(100000);
  });
});
