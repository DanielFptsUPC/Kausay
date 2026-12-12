import { ChangeDetectionStrategy, Component, DestroyRef, effect, ElementRef, inject, signal, viewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AudioError, canRecord, MAX_SECONDS, startRecording, type Recording } from '../core/audio';
import { ChatService, type ChatMessage } from '../core/chat.service';
import { EditionService } from '../core/edition.service';
import { clock, stamp } from '../core/format';

const SUGGESTIONS = ['Pronóstico de hoy', 'Estado de los ríos', 'Teléfonos de emergencia'];
const ORIGIN_ICONS = { en_vivo: 'bolt', guardado: 'history', sin_conexion: 'cloud_off', internet: 'public' } as const;

// Asistente flotante (abajo a la derecha): preguntas por texto o audio sobre lluvias y ríos.
@Component({
  selector: 'kausay-chat',
  imports: [MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './chat-widget.html',
  styleUrl: './chat-widget.scss'
})
export class ChatWidget {
  protected readonly chat = inject(ChatService);
  private readonly data = inject(EditionService);
  protected readonly open = signal(false);
  protected readonly online = signal(navigator.onLine);
  protected readonly recording = signal(false);
  protected readonly seconds = signal(0);
  protected readonly draft = signal('');
  protected readonly verifying = signal(false);
  protected readonly micAvailable = canRecord();
  protected readonly suggestions = SUGGESTIONS;
  protected readonly icons = ORIGIN_ICONS;

  private readonly log = viewChild<ElementRef<HTMLElement>>('log');
  private readonly field = viewChild<ElementRef<HTMLInputElement>>('field');
  private readonly fab = viewChild<ElementRef<HTMLButtonElement>>('fab');
  private recorder: Recording | null = null;
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor() {
    const destroy = inject(DestroyRef);
    const up = () => this.online.set(true), down = () => this.online.set(false);
    addEventListener('online', up);
    addEventListener('offline', down);
    destroy.onDestroy(() => { this.chat.stopSpeaking(); removeEventListener('online', up); removeEventListener('offline', down); this.stopTimer(); this.recorder?.cancel(); });
    // La conversación siempre muestra lo último.
    effect(() => {
      this.chat.messages();
      if (this.open()) setTimeout(() => { const el = this.log()?.nativeElement; if (el) el.scrollTop = el.scrollHeight; });
    });
  }

  protected toggle(): void {
    if (this.open()) return this.close();
    this.open.set(true);
    setTimeout(() => this.field()?.nativeElement.focus());
  }

  protected close(): void {
    this.cancelRecording();
    this.chat.stopSpeaking();
    this.open.set(false);
    setTimeout(() => this.fab()?.nativeElement.focus());
  }

  protected typed(event: Event): void {
    this.draft.set((event.target as HTMLInputElement).value);
  }

  protected submit(event: Event): void {
    event.preventDefault();
    // El campo manda: el dictado o el autocompletado pueden llenarlo sin avisar a la señal.
    const text = this.field()?.nativeElement.value ?? this.draft();
    if (!text.trim() || this.chat.busy()) return;
    this.draft.set('');
    void this.chat.ask(text, this.verifying());
    this.verifying.set(false);
  }

  protected toggleVerify(): void {
    this.verifying.update(on => !on);
    this.field()?.nativeElement.focus();
  }

  protected suggest(text: string): void {
    this.verifying.set(false);
    void this.chat.ask(text);
  }

  protected async startRecording(): Promise<void> {
    if (this.chat.busy()) return;
    if (!navigator.onLine) return this.chat.rejectOfflineAudio();
    try {
      this.recorder = await startRecording();
    } catch (error) {
      return this.data.notify(error instanceof AudioError ? error.message : 'No pude usar el micrófono.');
    }
    this.seconds.set(0);
    this.recording.set(true);
    this.timer = setInterval(() => {
      this.seconds.update(s => s + 1);
      if (this.seconds() >= MAX_SECONDS) void this.sendRecording();
    }, 1000);
  }

  protected async sendRecording(): Promise<void> {
    const recorder = this.recorder;
    if (!recorder) return;
    this.cancelState();
    try {
      const { data, seconds } = await recorder.stop();
      await this.chat.askAudio(data, seconds);
    } catch (error) {
      this.data.notify(error instanceof AudioError ? error.message : 'No pude enviar el audio.');
    }
  }

  protected cancelRecording(): void {
    this.recorder?.cancel();
    this.cancelState();
  }

  protected timeText(): string {
    const s = this.seconds();
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  protected originText(message: ChatMessage): string {
    const at = message.updated;
    switch (message.origin) {
      case 'en_vivo': return 'En vivo · SENAMHI' + (at ? ' ' + clock(at) : '');
      case 'internet': return 'Internet';
      case 'sin_conexion': return 'Sin conexión · datos guardados' + (at ? ' ' + stamp(at) : '');
      default: return 'Última consulta' + (at ? ' ' + stamp(at) : '');
    }
  }

  private cancelState(): void {
    this.stopTimer();
    this.recorder = null;
    this.recording.set(false);
  }

  private stopTimer(): void {
    clearInterval(this.timer);
    this.timer = undefined;
  }
}
