import type { District } from './official-domain.mjs';
import type { ChatEdition } from './chat.mjs';

export interface AffectedReport {
  year: string;
  headline: string;
  leader: { department: string; district: string };
  text: string;
}
export function affectedReport(input: { history: unknown; districts: District[]; edition?: ChatEdition | null; focus?: District | null; now?: number }): AffectedReport | null;
