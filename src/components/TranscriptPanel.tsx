"use client";

import { useEffect, useMemo, useRef } from "react";
import { MAX_TRANSCRIPT_CHARS } from "@/lib/schema";
import { EXAMPLES } from "@/lib/examples";
import type { Range } from "@/lib/quote";
import { parseTranscript, plural, speakersOf } from "@/lib/transcript";
import { Bubble, TourButtons } from "./Bubble";
import { Marker } from "./Marker";

export type Phase = "idle" | "invalid" | "loading" | "done" | "error";

type Props = {
  text: string;
  phase: Phase;
  invalidReason: "empty" | "too_long" | null;
  tour: number;
  /** Позиции цитат задач в тексте (индекс = номер задачи), null — цитату не нашли. */
  sources: (Range | null)[];
  active: number;
  onActivate: (i: number) => void;
  onText: (v: string) => void;
  onSubmit: () => void;
  onEdit: () => void;
  onPaste: () => void;
  onExample: (text: string) => void;
  onNext: () => void;
  onSkip: () => void;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
};

type Seg = { text: string; task: number | null };

/** Режет реплику на куски: обычный текст и фрагменты-источники задач. */
function segments(body: string, start: number, sources: (Range | null)[]): Seg[] {
  const end = start + body.length;
  const marks = sources
    .map((r, i) => (r ? { s: Math.max(r.start, start) - start, e: Math.min(r.end, end) - start, i } : null))
    .filter((m): m is { s: number; e: number; i: number } => !!m && m.e > m.s)
    .sort((a, b) => a.s - b.s);
  const out: Seg[] = [];
  let pos = 0;
  for (const m of marks) {
    if (m.s < pos) continue; // перекрытия: оставляем первую задачу
    if (m.s > pos) out.push({ text: body.slice(pos, m.s), task: null });
    out.push({ text: body.slice(m.s, m.e), task: m.i });
    pos = m.e;
  }
  if (pos < body.length) out.push({ text: body.slice(pos), task: null });
  return out;
}

export function TranscriptPanel({ textareaRef, ...p }: Props) {
  const editing = p.phase === "idle" || p.phase === "invalid" || p.phase === "error";
  const loading = p.phase === "loading";
  const lines = useMemo(() => parseTranscript(p.text), [p.text]);
  const speakers = useMemo(() => speakersOf(lines), [lines]);
  const activeRef = useRef<HTMLElement | null>(null);

  // При выборе задачи прокручиваем расшифровку к её источнику.
  useEffect(() => {
    if (p.active >= 0) activeRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [p.active]);

  const n = p.text.length;
  const tooLong = n > MAX_TRANSCRIPT_CHARS;
  const meta = speakers.length
    ? `${speakers.length} ${plural(speakers.length, "участник", "участника", "участников")}: ${speakers.join(", ")}`
    : `${lines.length} ${plural(lines.length, "фраза", "фразы", "фраз")}`;

  return (
    <section
      aria-labelledby="src-title"
      className={`flex min-w-0 flex-[1_1_480px] flex-col rounded-2xl bg-field lg:min-h-[720px] ${
        p.phase === "invalid" ? "shadow-[0_0_0_2px_#C4321C]" : "shadow-[0_0_0_1px_#E2DED4]"
      }`}
    >
      <div className="flex min-h-[61px] flex-wrap items-center gap-3 border-b border-line px-6 py-3">
        <h2 id="src-title" className="m-0 font-mono text-xs font-medium tracking-[0.08em] uppercase">
          Расшифровка
        </h2>
        {editing ? (
          <span className={`font-mono text-xs ${tooLong ? "font-semibold text-danger" : "text-muted"}`}>
            {n ? `${n.toLocaleString("ru-RU")} ${plural(n, "символ", "символа", "символов")}` : "Пусто"}
            {tooLong && ` из ${MAX_TRANSCRIPT_CHARS.toLocaleString("ru-RU")}`}
          </span>
        ) : (
          <span className="text-[13px] text-muted">{meta}</span>
        )}
        {p.phase === "done" && (
          <button
            type="button"
            onClick={p.onEdit}
            className="btn-focus ml-auto flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-sm hover:bg-paper"
          >
            <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 20h4L19 9l-4-4L4 16v4z" />
            </svg>
            Изменить текст
          </button>
        )}
      </div>

      {editing && (
        <>
          <label htmlFor="transcript" className="sr-only">
            Текст встречи
          </label>
          <textarea
            id="transcript"
            ref={textareaRef}
            value={p.text}
            onChange={(e) => p.onText(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                e.preventDefault();
                p.onSubmit();
              }
            }}
            aria-invalid={p.phase === "invalid"}
            aria-describedby={p.phase === "invalid" ? "invalid-hint" : undefined}
            placeholder="Вставьте сюда текст встречи. Подойдёт расшифровка из Zoom или Телемоста, заметки или просто пересказ: «Договорились выпустить первую версию в пятницу. Аня подготовит макет, Борис проверит форму.»"
            className="min-h-[300px] w-full flex-1 resize-none border-0 bg-transparent p-6 text-base leading-[1.7] text-ink outline-none placeholder:text-faint lg:min-h-[440px]"
          />
          {p.tour === 1 && (
            <div className="mk-in flex items-end gap-3 px-6 pb-3.5">
              <Marker mood="point" size={56} className="mk-bob" />
              <Bubble className="max-w-[300px]">
                {p.text.trim() ? "Текст на месте. Можно жать «Дальше»." : "Сначала вставь сюда расшифровку. Можно из буфера или взять пример ниже."}
                <TourButtons onNext={p.onNext} onSkip={p.onSkip} step="1 из 3" />
              </Bubble>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2 px-6 pb-[18px]">
            <button
              type="button"
              onClick={p.onPaste}
              className="btn-focus flex min-h-9 items-center gap-1.5 rounded-lg border border-edge bg-white px-3 text-[13px] font-medium hover:bg-paper"
            >
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <rect x="6" y="4" width="12" height="17" rx="2" />
                <path d="M9 4h6v3H9z" />
              </svg>
              Вставить из буфера
            </button>
            <span aria-hidden="true" className="mx-1 h-5 w-px bg-edge" />
            <span className="text-[13px] text-muted">Примеры:</span>
            {EXAMPLES.map((ex) => (
              <button
                key={ex.label}
                type="button"
                onClick={() => p.onExample(ex.text)}
                className="btn-focus min-h-9 rounded-lg px-2.5 text-[13px] underline decoration-[#C9C4B8] underline-offset-4 hover:bg-paper"
              >
                {ex.label}
              </button>
            ))}
          </div>
        </>
      )}

      {!editing && (
        <div className="relative flex-1 overflow-hidden px-6 pt-3 pb-5">
          {loading && (
            <div
              aria-hidden="true"
              className="anim-scan pointer-events-none absolute inset-x-0 top-[40%] z-[2] flex h-16 items-center justify-end gap-2 bg-[linear-gradient(transparent,rgba(255,224,102,0.5),transparent)] pr-[18px]"
            >
              <span className="rounded-[10px] border-[1.5px] border-ink bg-white px-2.5 py-1 text-[13px] font-medium shadow-[2px_2px_0_#17181A]">Читаю…</span>
              <Marker mood="think" size={42} />
            </div>
          )}
          <ol className="m-0 flex list-none flex-col p-0">
            {lines.map((l, li) => {
              const segs = p.phase === "done" ? segments(l.body, l.start, p.sources) : [{ text: l.body, task: null }];
              return (
                <li key={li} className="flex gap-3.5 border-b border-dashed border-line py-3">
                  {l.speaker && (
                    <span aria-hidden="true" className="flex size-[30px] flex-none items-center justify-center rounded-lg bg-ink text-[13px] font-semibold text-bar">
                      {l.speaker[0]}
                    </span>
                  )}
                  <div className="flex min-w-0 flex-col gap-0.5">
                    {l.speaker && <span className="text-[13px] font-semibold">{l.speaker}</span>}
                    <p className="m-0 text-base leading-[1.65]">
                      {segs.map((s, si) =>
                        s.task === null ? (
                          <span key={si}>{s.text}</span>
                        ) : (
                          <mark
                            key={si}
                            ref={s.task === p.active ? (el) => { activeRef.current = el; } : undefined}
                            onMouseEnter={() => p.onActivate(s.task!)}
                            onClick={() => p.onActivate(s.task!)}
                            title={`Источник задачи ${s.task + 1}`}
                            className={`hl-mark cursor-pointer rounded-[3px] px-0.5 py-px text-ink transition-colors duration-200 ${
                              s.task === p.active ? "bg-hl" : "hl-soft"
                            }`}
                          >
                            {s.text}
                            <sup className="ml-0.5 font-mono text-[10px] text-muted">{s.task + 1}</sup>
                          </mark>
                        ),
                      )}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 border-t border-line py-3.5 pr-4 pl-6">
        {p.phase === "invalid" && (
          <div id="invalid-hint" role="alert" className="mk-in flex items-end gap-2.5">
            <Marker mood="shrug" size={44} className="mk-bob" />
            <Bubble label={false} tone="danger" className="max-w-[280px]">
              {p.invalidReason === "too_long" ? (
                <>
                  <b className="text-danger">Слишком длинно.</b> Я читаю до {MAX_TRANSCRIPT_CHARS.toLocaleString("ru-RU")} символов. Сократи текст или разбей встречу на части.
                </>
              ) : (
                <>
                  <b className="text-danger">Тут пусто.</b> Вставь текст встречи, и я всё разберу.
                </>
              )}
            </Bubble>
          </div>
        )}
        {p.tour === 2 && editing && (
          <div className="mk-in ml-auto flex items-end gap-2.5">
            <Bubble className="max-w-[280px]">
              Теперь жми «Составить итог» или Ctrl + Enter. Обычно это 5–15 секунд.
              <TourButtons onNext={p.onNext} onSkip={p.onSkip} step="2 из 3" />
            </Bubble>
            <Marker mood="point" size={48} className="mk-bob" />
          </div>
        )}
        {p.phase !== "done" && (
          <button
            type="button"
            onClick={p.onSubmit}
            disabled={loading}
            className={`btn-focus flex min-h-12 items-center gap-2.5 rounded-xl bg-ink px-[22px] text-[15px] font-semibold text-white hover:bg-black disabled:opacity-55 ${
              p.tour === 2 && editing ? "" : "ml-auto"
            }`}
          >
            {loading ? "Составляем итог…" : "Составить итог"}
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        )}
        {p.phase === "done" && p.sources.some(Boolean) && (
          <span className="ml-auto text-[13px] text-muted">
            <span className="hl-soft px-0.5">Подчёркнуто</span> — откуда взяты задачи
          </span>
        )}
      </div>
    </section>
  );
}
