import type { District, Warnings, Station, Nowcast } from './official-domain.mjs';

export interface ChatEdition {
  avisos?: Warnings;
  rios?: { stations: Station[]; lastSuccessAt?: string | null };
  ahora?: unknown;
}
export type ChatTopic = 'lluvia' | 'rios' | 'emergencia' | 'consejo' | 'reporte' | 'verificar' | 'saludo' | 'otro';
export interface ChatAnswer { text: string; headline?: string; district: { id: string; name: string } | null; topic: ChatTopic }
export interface ChatTurn { role: 'user' | 'bot'; text: string }

export const EMERGENCY_CONTACTS: { number: string; name: string }[];
export function matchDistrict(text: string, districts: District[]): District | null;
export const GREETING: string;
export const OFF_TOPIC: string;
export const NOT_UNDERSTOOD: string;
export const OPTIONS: string[];
export function offersOptions(text: string): boolean;
export function isShortcut(text: string): boolean;
export function isGreeting(text: string): boolean;
export function smallTalk(text: string, history?: ChatTurn[]): string | null;
export function isFollowUp(text: string, history?: ChatTurn[]): boolean;
export function intentOf(text: string): ChatTopic;
export function answerFromEdition(input: { text?: string; districts: District[]; edition: ChatEdition; districtId?: string | null; now?: number; history?: ChatTurn[]; background?: unknown }): ChatAnswer;
export type { Nowcast };
