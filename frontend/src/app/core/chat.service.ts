import { computed, inject, Injectable, signal } from '@angular/core';
import { answerFromEdition, offersOptions, smallTalk } from '@shared/chat.mjs';
import { EditionService } from './edition.service';

export type ChatOrigin = 'en_vivo' | 'guardado' | 'sin_conexion' | 'internet';
export interface ChatSource { titulo: string; url: string }
export interface ChatMessage {
  id: number;
  role: 'user' | 'bot';
  text: string;
  audio?: boolean;
  pending?: boolean;
  origin?: ChatOrigin;
  updated?: string | null;
  ai?: boolean;
  /** Tras esta respuesta se vuelven a mostrar las opciones. */
  options?: boolean;
  sources?: ChatSource[];
  /** Voz de Gemini ya descargada (URL local), para repetirla sin volver a pedirla. */
  sound?: string;
}
interface ChatAudio { tipo: string; datos: string }
interface ChatReply {
  respuesta: string; transcripcion?: string | null; origen?: 'en_vivo' | 'guardado'; actualizado?: string | null; modelo?: string | null;
  veredicto?: string; sinAudio?: boolean; fuente?: 'internet'; fuentes?: ChatSource[]; audio?: ChatAudio;
}

const REQUEST_MS = 30000;
const VOICE_MS = 40000;
const HISTORY_TURNS = 6;
const WELCOME = 'Hola. Pregúntame por la lluvia o los ríos de tu distrito.';
const clockText = (seconds: number) => Math.floor(seconds / 60) + ':' + String(Math.round(seconds % 60)).padStart(2, '0');

export function soundUrl(audio: ChatAudio): string {
  const bytes = Uint8Array.from(atob(audio.datos), char => char.charCodeAt(0));
  return URL.createObjectURL(new Blob([bytes], { type: audio.tipo }));
}

// Conversación del asistente. Con internet pregunta al servidor, que consulta a SENAMHI en el momento y, si el portal
// no tiene la respuesta, la busca en internet; sin internet, o si el servidor no responde, contesta con los últimos
// datos que la página ya descargó. Las respuestas se pueden escuchar con la voz de Gemini (o la del navegador si falla).
@Injectable({ providedIn: 'root' })
export class ChatService {
  private readonly data = inject(EditionService);
  private seq = 0;
  private player: HTMLAudioElement | null = null;
  readonly messages = signal<ChatMessage[]>([{ id: 0, role: 'bot', text: WELCOME }]);
  readonly busy = signal(false);
  readonly started = computed(() => this.messages().some(m => m.role === 'user'));
  /** Mensaje que se está leyendo en voz alta. */
  readonly speaking = signal<number | null>(null);

  async ask(question: string, verify = false): Promise<void> {
    const text = question.trim().slice(0, 500);
    if (!text || this.busy()) return;
    const historial = this.history();
    const bot = this.begin({ role: 'user', text });
    // Saludo, gracias o despedida se contestan al instante, con o sin internet.
    const talk = verify ? null : smallTalk(text);
    if (talk) return this.finish(bot, { text: talk, options: offersOptions(talk) });
    const reply = await this.remote({ texto: text, distrito: this.data.districtId(), ...(historial.length && { historial }), ...(verify && { verificar: true }) });
    if (reply && 'error' in reply) return this.finish(bot, { text: reply.error });
    if (reply) return this.finish(bot, this.fromServer(reply));
    const saved = this.local(text);
    this.finish(bot, verify ? { ...saved, text: 'Ahora no puedo revisar mensajes. Estos son los datos guardados:\n\n' + saved.text } : saved);
  }

  async askAudio(data: string, seconds: number): Promise<void> {
    if (this.busy()) return;
    const label = 'Audio · ' + clockText(seconds);
    const historial = this.history();
    const bot = this.begin({ role: 'user', text: label, audio: true });
    const reply = await this.remote({ audio: { tipo: 'audio/wav', datos: data }, distrito: this.data.districtId(), ...(historial.length && { historial }) }, VOICE_MS);
    if (reply && 'error' in reply) return this.finish(bot, { text: reply.error });
    if (!reply) return this.finish(bot, { text: 'No pude enviar el audio. Intenta de nuevo o escribe tu pregunta.' });
    if (reply.transcripcion) this.patch(bot - 1, { text: reply.transcripcion });
    this.finish(bot, this.fromServer(reply));
    // Conversación por voz: quien habló recibe la respuesta hablada.
    if (reply.audio) void this.speak(bot);
  }

  // Sin internet no hay quien escuche el audio.
  rejectOfflineAudio(): void {
    this.messages.update(list => [...list, { id: ++this.seq, role: 'bot', text: 'Sin internet no puedo escuchar audios. Escribe tu pregunta y te respondo con los datos guardados.', origin: 'sin_conexion' }]);
  }

  /** Lee una respuesta en voz alta; si ya se está leyendo, la detiene. */
  async speak(id: number): Promise<void> {
    if (this.speaking() === id) return this.stopSpeaking();
    this.stopSpeaking();
    const message = this.messages().find(m => m.id === id);
    if (!message?.text || message.pending) return;
    this.speaking.set(id);
    let url: string | null = message.sound ?? null;
    if (!url && navigator.onLine) {
      url = await this.synthesize(message.text);
      if (url) this.patch(id, { sound: url });
    }
    if (this.speaking() !== id) return; // la persona la detuvo o pidió otra mientras se preparaba
    if (url && (await this.play(id, url))) return;
    this.speakWithBrowser(id, message.text);
  }

  stopSpeaking(): void {
    this.player?.pause();
    this.player = null;
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
    this.speaking.set(null);
  }

  // Lo último que se habló, para que el servidor entienda preguntas como «¿y mañana?».
  private history(): { rol: 'user' | 'bot'; texto: string }[] {
    return this.messages()
      .filter(m => m.id !== 0 && !m.pending && m.text && !(m.role === 'user' && m.audio && m.text.startsWith('Audio ·')))
      .slice(-HISTORY_TURNS)
      .map(m => ({ rol: m.role, texto: m.text.slice(0, 300) }));
  }

  private begin(user: Omit<ChatMessage, 'id'>): number {
    const userId = ++this.seq, botId = ++this.seq;
    this.messages.update(list => [...list, { ...user, id: userId }, { id: botId, role: 'bot', text: '', pending: true }]);
    this.busy.set(true);
    return botId;
  }

  private finish(id: number, reply: Partial<ChatMessage>): void {
    this.patch(id, { pending: false, ...reply });
    this.busy.set(false);
  }

  private patch(id: number, change: Partial<ChatMessage>): void {
    this.messages.update(list => list.map(m => (m.id === id ? { ...m, ...change } : m)));
  }

  private fromServer(reply: ChatReply): Partial<ChatMessage> {
    const web = reply.fuente === 'internet';
    return {
      text: reply.respuesta,
      options: offersOptions(reply.respuesta),
      origin: web ? 'internet' : reply.origen ?? 'guardado',
      updated: reply.actualizado ?? null,
      ai: Boolean(reply.modelo) && !reply.veredicto && !reply.sinAudio,
      ...(web && reply.fuentes?.length && { sources: reply.fuentes }),
      ...(reply.audio && { sound: soundUrl(reply.audio) })
    };
  }

  // Los mismos datos de la página, sin red: lo que ve la persona en Inicio es lo que responde el asistente.
  private local(text: string): Partial<ChatMessage> {
    const districts = this.data.districts();
    const updated = this.data.avisos().lastSuccessAt;
    const origin: ChatOrigin = navigator.onLine ? 'guardado' : 'sin_conexion';
    if (!districts.length) return { text: 'Todavía no tengo datos guardados. Conéctate a internet y vuelve a preguntar.', origin };
    const answer = answerFromEdition({
      text, districts, districtId: this.data.districtId(), now: Date.now(),
      edition: { avisos: this.data.avisos(), rios: this.data.rios(), ahora: this.data.ahora() }
    });
    if (offersOptions(answer.text)) return { text: answer.text, options: true };
    return { text: answer.text, origin, updated };
  }

  // null = sin respuesta útil del servidor (sin red, caído, sin asistente): se responde con los datos guardados.
  private async remote(body: unknown, timeout = REQUEST_MS): Promise<ChatReply | { error: string } | null> {
    if (!navigator.onLine) return null;
    try {
      const response = await fetch('api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(timeout) });
      const json = await response.json().catch(() => null);
      if (response.ok && typeof json?.respuesta === 'string') return json as ChatReply;
      if ([400, 413].includes(response.status) && typeof json?.error === 'string') return { error: json.error };
      return null;
    } catch {
      return null;
    }
  }

  // La voz de Gemini para una respuesta que se escribió sin audio.
  private async synthesize(text: string): Promise<string | null> {
    try {
      const response = await fetch('api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ leer: text }), signal: AbortSignal.timeout(VOICE_MS) });
      const json = await response.json().catch(() => null);
      return response.ok && json?.audio?.datos ? soundUrl(json.audio) : null;
    } catch {
      return null;
    }
  }

  // true si el audio empezó a sonar; false si el navegador lo bloqueó o no pudo reproducirlo.
  private async play(id: number, url: string): Promise<boolean> {
    if (typeof Audio === 'undefined') return false;
    const player = new Audio(url);
    const done = () => { if (this.player === player) { this.player = null; if (this.speaking() === id) this.speaking.set(null); } };
    player.onended = done;
    player.onerror = done;
    this.player = player;
    try {
      await player.play();
      return true;
    } catch {
      this.player = null;
      return false;
    }
  }

  // Respaldo sin red o sin voz de Gemini: la voz del propio navegador.
  private speakWithBrowser(id: number, text: string): void {
    if (typeof speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined') return this.speaking.set(null);
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'es-PE';
    const done = () => { if (this.speaking() === id) this.speaking.set(null); };
    utterance.onend = done;
    utterance.onerror = done;
    speechSynthesis.speak(utterance);
  }
}
