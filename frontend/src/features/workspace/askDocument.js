// Pure helpers for "Ask this document" and the AI provider wording shared with the dataset Ask tab.

export const EXAMPLES = ['Summarise this document', 'What are the main findings?', 'Which dates and numbers matter most?'];
export const MAX_QUESTION = 500;

const NAMES = { gemini: 'Google Gemini', ollama: 'Ollama' };

/** Server description of the provider -> what the screen needs (display name, and whether data stays on the server). */
export function providerView(p) {
  if (!p) return null;
  return { ...p, name: NAMES[p.provider] ?? p.provider, local: p.data_leaves_server === false };
}

/** Request body. Only earlier QUESTIONS are sent back; answers never are. */
export function askBody(question, turns, useAi) {
  return { question: question.trim(), history: turns.filter((t) => t.role === 'user').map((t) => t.text).slice(-4), use_ai: useAi };
}

export function pageLabel(c, estimated) {
  const word = estimated ? 'section' : 'page';
  return c.page_end && c.page_end !== c.page_start ? `${word}s ${c.page_start}–${c.page_end}` : `${word} ${c.page_start}`;
}

/** One line under the answer that says who wrote it. */
export function sourceLine(r) {
  if (r.mode === 'ai') {
    const cut = r.removed_unsupported ? ` ${r.removed_unsupported} sentence${r.removed_unsupported === 1 ? ' was' : 's were'} removed because the document did not support ${r.removed_unsupported === 1 ? 'it' : 'them'}.` : '';
    return `Written by ${NAMES[r.ai.provider] ?? r.ai.label ?? 'an AI model'} from this document. Check the quotes before relying on it.${cut}`;
  }
  const why = r.ai.requested && r.ai.reason ? ` ${r.ai.reason}` : '';
  return r.mode === 'quotes' ? `Direct quotes; no AI wrote this.${why}` : why.trim();
}
