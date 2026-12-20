/**
 * Поиск цитаты в расшифровке. Модель обязана цитировать дословно,
 * но может поменять кавычки, регистр или пробелы — их не считаем расхождением.
 */

const QUOTES = /[«»"“”„'‘’`]/g;

function normChar(ch: string): string {
  const c = ch.toLowerCase();
  if (c === "ё") return "е";
  if (c === "—" || c === "–") return "-";
  return c;
}

/** Нормализованная строка + карта: индекс в нормализованной → индекс в исходной. */
function normalize(src: string): { norm: string; map: number[] } {
  let norm = "";
  const map: number[] = [];
  let prevSpace = true;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (QUOTES.test(ch)) {
      QUOTES.lastIndex = 0;
      continue;
    }
    QUOTES.lastIndex = 0;
    if (/\s/.test(ch)) {
      if (prevSpace) continue;
      norm += " ";
      map.push(i);
      prevSpace = true;
      continue;
    }
    norm += normChar(ch);
    map.push(i);
    prevSpace = false;
  }
  if (norm.endsWith(" ")) {
    norm = norm.slice(0, -1);
    map.pop();
  }
  return { norm, map };
}

function trimPunct(s: string): string {
  return s.replace(QUOTES, "").replace(/^[\s.,;:!?…-]+|[\s.,;:!?…-]+$/g, "");
}

export type Range = { start: number; end: number };

/** Возвращает позицию цитаты в тексте (в индексах исходной строки) или null. */
export function findQuote(text: string, quote: string): Range | null {
  const q = normalize(trimPunct(quote)).norm;
  if (q.length < 3) return null;
  const { norm, map } = normalize(text);
  const at = norm.indexOf(q);
  if (at === -1) return null;
  return { start: map[at], end: map[at + q.length - 1] + 1 };
}
