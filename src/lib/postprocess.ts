import { findQuote } from "./quote";
import type { ModelOutput, SummaryResult } from "./schema";

function clean(v: string | null | undefined): string | null {
  const s = (v ?? "").trim();
  if (!s || /^(null|не назван[оа]?|нет|—|-)$/i.test(s)) return null;
  return s;
}

/**
 * Имя ответственного должно встречаться в расшифровке (с учётом падежей: Аня/Ане/Аней).
 * Если модель назвала человека, которого в тексте нет, это выдумка — убираем.
 */
export function ownerMentioned(owner: string, transcript: string): boolean {
  const t = transcript.toLowerCase().replace(/ё/g, "е");
  return owner
    .toLowerCase()
    .replace(/ё/g, "е")
    .split(/[\s,]+/)
    .filter(Boolean)
    .every((word) => {
      const stem = word.length > 4 ? word.slice(0, word.length - 2) : word.slice(0, Math.max(2, word.length - 1));
      return t.includes(stem);
    });
}

/** Приводит ответ модели к виду для клиента и страхует от выдумок. */
export function postprocess(out: ModelOutput, transcript: string): SummaryResult {
  const tasks = out.tasks
    .map((t) => {
      const title = (t.title ?? "").trim();
      let owner = clean(t.owner);
      if (owner && !ownerMentioned(owner, transcript)) owner = null;
      const rawQuote = clean(t.quote);
      const quote = rawQuote && findQuote(transcript, rawQuote) ? rawQuote : null;
      return { title, owner, due: clean(t.due), quote };
    })
    .filter((t) => t.title.length > 0);
  return { summary: out.summary.trim(), tasks };
}
