/**
 * Разбор расшифровки на реплики для режима чтения.
 * «Имя: текст» — реплика участника, иначе текст делится на предложения.
 * Для каждой реплики храним её позицию в исходном тексте, чтобы подсвечивать цитаты.
 */

export type Line = {
  speaker: string;
  body: string;
  /** Индекс начала body в исходном тексте. */
  start: number;
};

const SPEAKER = /^([А-ЯЁA-Z][А-ЯЁA-Zа-яёa-z.\-]*(?:\s[А-ЯЁA-Z][а-яёa-z.\-]*)?)\s*:\s*/;

export function parseTranscript(text: string): Line[] {
  const out: Line[] = [];
  let offset = 0;
  for (const rawLine of text.split("\n")) {
    const lineStart = offset;
    offset += rawLine.length + 1;
    const lead = rawLine.length - rawLine.trimStart().length;
    const line = rawLine.trim();
    if (!line) continue;
    const m = line.match(SPEAKER);
    if (m && m[0].length < line.length && m[1].length <= 30) {
      out.push({ speaker: m[1], body: line.slice(m[0].length), start: lineStart + lead + m[0].length });
      continue;
    }
    const re = /[^.!?…]+(?:[.!?…]+|$)/g;
    let mm: RegExpExecArray | null;
    while ((mm = re.exec(line))) {
      const s = mm[0];
      const trimmedLead = s.length - s.trimStart().length;
      const body = s.trim();
      if (body) out.push({ speaker: "", body, start: lineStart + lead + mm.index + trimmedLead });
    }
  }
  return out;
}

export function speakersOf(lines: Line[]): string[] {
  return [...new Set(lines.map((l) => l.speaker).filter(Boolean))];
}

/** Русские окончания: 1 задача, 2 задачи, 5 задач. */
export function plural(n: number, one: string, few: string, many: string): string {
  const a = n % 10;
  const b = n % 100;
  if (a === 1 && b !== 11) return one;
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return few;
  return many;
}
