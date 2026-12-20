"use client";

import { useEffect, useRef } from "react";
import type { SummaryResult } from "@/lib/schema";
import { plural } from "@/lib/transcript";
import { Bubble, TourButtons } from "./Bubble";
import { Marker } from "./Marker";
import type { Phase } from "./TranscriptPanel";

type Props = {
  phase: Phase;
  result: SummaryResult | null;
  error: { title: string; text: string; retry: boolean } | null;
  tour: number;
  active: number;
  copied: boolean;
  slow: boolean;
  lineCount: number;
  speakerCount: number;
  onActivate: (i: number) => void;
  onRetry: () => void;
  onCancel: () => void;
  onCopy: () => void;
  onTour: () => void;
  onNext: () => void;
  onSkip: () => void;
};

const Person = () => (
  <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="flex-none">
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
  </svg>
);
const Calendar = () => (
  <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="flex-none">
    <rect x="3.5" y="5" width="17" height="15" rx="2" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </svg>
);


export function ResultPanel(p: Props) {
  const ref = useRef<HTMLElement>(null);
  const idle = p.phase === "idle" || p.phase === "invalid";

  // На телефоне итог ниже расшифровки — показываем его, когда он готов.
  useEffect(() => {
    if ((p.phase === "done" || p.phase === "error") && window.matchMedia("(max-width: 1040px)").matches) {
      ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [p.phase]);

  const tasks = p.result?.tasks ?? [];
  const act = p.active >= 0 ? tasks[p.active] : undefined;

  return (
    <section
      ref={ref}
      aria-labelledby="res-title"
      aria-live="polite"
      aria-busy={p.phase === "loading"}
      className="flex min-w-0 flex-[1.15_1_540px] scroll-mt-4 flex-col rounded-2xl bg-white shadow-[0_0_0_1px_#E2DED4,0_12px_32px_-20px_rgba(23,24,26,0.25)] lg:min-h-[720px]"
    >
      <div className="flex min-h-[61px] items-center gap-3 border-b border-line-soft py-3 pr-4 pl-7">
        <h2 id="res-title" className="m-0 font-mono text-xs font-medium tracking-[0.08em] uppercase">
          Итог встречи
        </h2>
        {p.phase === "done" && (
          <button
            type="button"
            onClick={p.onCopy}
            className="btn-focus ml-auto flex min-h-9 items-center gap-1.5 rounded-lg border border-edge bg-white px-3 text-[13px] font-medium hover:bg-paper"
          >
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="8" y="8" width="12" height="12" rx="2" />
              <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
            </svg>
            {p.copied ? "Скопировано" : "Скопировать"}
          </button>
        )}
      </div>

      {idle && (
        <div className="flex flex-col gap-7 px-7 py-10">
          {p.tour === 0 && (
            <div className="mk-in flex flex-wrap items-end gap-4">
              <Marker mood="hello" size={104} className="mk-bob" />
              <Bubble className="max-w-[340px]">
                <b className="text-[17px]">Привет! Я Маркер.</b>
                <br />
                Живу тут и помогаю разбирать встречи: читаю расшифровку, выделяю главное и подсвечиваю, кто что пообещал.
                <TourButtons next="Покажи, как" skip="Разберусь сам" onNext={p.onTour} onSkip={p.onSkip} />
              </Bubble>
            </div>
          )}
          {p.tour === 3 && (
            <div className="mk-in flex items-end gap-3">
              <Marker mood="point" size={64} className="mk-bob" />
              <Bubble className="max-w-[340px]">
                А здесь будет итог: резюме и задачи. У каждой задачи будет цитата, откуда я её взял. Ничего не придумываю.
                <TourButtons next="Понятно" onNext={p.onNext} onSkip={p.onSkip} step="3 из 3" />
              </Bubble>
            </div>
          )}
          <div className="flex max-w-[520px] flex-col gap-2.5">
            <p className="m-0 text-[26px] leading-tight font-semibold tracking-[-0.02em]">Вставьте текст встречи слева, и здесь появится итог</p>
            <p className="m-0 text-[15px] leading-relaxed text-muted">
              Ответственных и сроки укажем, только если их назвали на встрече. Ничего не додумываем, а у каждой задачи будет ссылка на фразу, откуда она взялась.
            </p>
          </div>
          <div aria-hidden="true" className="flex flex-col gap-3 rounded-[14px] border border-dashed border-edge p-[22px]">
            <span className="font-mono text-[11px] tracking-[0.08em] text-[#8A8C90]">РЕЗЮМЕ</span>
            <div className="h-2.5 rounded-[5px] bg-skel" />
            <div className="h-2.5 w-[82%] rounded-[5px] bg-skel" />
            <span className="mt-3 font-mono text-[11px] tracking-[0.08em] text-[#8A8C90]">ЗАДАЧИ</span>
            {[0, 1].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <span className="size-[22px] rounded-full bg-skel" />
                <div className="h-2.5 flex-1 rounded-[5px] bg-skel" />
                <div className="h-2.5 w-20 rounded-[5px] bg-skel" />
                <div className="h-2.5 w-[90px] rounded-[5px] bg-skel" />
              </div>
            ))}
          </div>
        </div>
      )}

      {p.phase === "loading" && (
        <div role="status" className="flex flex-col gap-6 px-7 py-10">
          <div className="flex items-center gap-3">
            <svg className="animate-spin" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#17181A" strokeWidth="2.6" strokeLinecap="round">
              <path d="M21 12a9 9 0 1 1-9-9" />
            </svg>
            <span className="text-lg font-semibold">
              Читаем {p.lineCount} {plural(p.lineCount, "реплику", "реплики", "реплик")}
              {p.speakerCount > 0 && ` от ${p.speakerCount} ${plural(p.speakerCount, "участника", "участников", "участников")}`}…
            </span>
          </div>
          <p className="m-0 text-sm text-muted">
            {p.slow ? "Дольше обычного, но мы ещё работаем. Текст никуда не денется." : "Обычно это занимает 5–15 секунд. Текст никуда не денется."}{" "}
            <button type="button" onClick={p.onCancel} className="btn-focus rounded text-ink underline underline-offset-4 hover:text-black">
              Отменить
            </button>
          </p>
          <div aria-hidden="true" className="anim-pulse flex flex-col gap-3">
            <div className="h-3 rounded-md bg-skel" />
            <div className="h-3 rounded-md bg-skel" />
            <div className="h-3 w-[64%] rounded-md bg-skel" />
            <div className="mt-5 h-14 rounded-xl bg-skel-2" />
            <div className="h-14 rounded-xl bg-skel-2" />
            <div className="h-14 rounded-xl bg-skel-2" />
          </div>
        </div>
      )}

      {p.phase === "error" && p.error && (
        <div role="alert" className="flex max-w-[560px] flex-1 flex-col items-start justify-center gap-3.5 px-7 py-10">
          <div className="mk-in flex items-end gap-3">
            <Marker mood="sad" size={72} className="mk-bob" />
            <span className="rounded-xl border-[1.5px] border-ink bg-white px-3 py-1.5 text-sm shadow-[3px_3px_0_#17181A]">Ой. Текст я сохранил, честно.</span>
          </div>
          <p className="m-0 text-2xl font-semibold tracking-[-0.01em]">{p.error.title}</p>
          <p className="m-0 text-[15px] leading-relaxed text-muted">{p.error.text}</p>
          {p.error.retry && (
            <button
              type="button"
              onClick={p.onRetry}
              autoFocus
              className="btn-focus mt-1.5 flex min-h-12 items-center gap-2 rounded-xl bg-ink px-5 text-[15px] font-semibold text-white hover:bg-black"
            >
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                <path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" />
              </svg>
              Попробовать ещё раз
            </button>
          )}
        </div>
      )}

      {p.phase === "done" && p.result && (
        <div className="flex flex-col gap-8 px-7 pt-7 pb-8">
          <section aria-labelledby="sum-title" className="flex flex-col gap-3">
            <h3 id="sum-title" className="m-0 font-mono text-[11px] font-medium tracking-[0.08em] text-muted">
              РЕЗЮМЕ
            </h3>
            <p className="m-0 text-xl leading-relaxed tracking-[-0.005em] text-pretty">{p.result.summary}</p>
          </section>

          <section aria-labelledby="tasks-title" className="flex flex-col gap-2.5">
            <div className="flex items-center gap-2.5">
              <h3 id="tasks-title" className="m-0 font-mono text-[11px] font-medium tracking-[0.08em] text-muted">
                ЗАДАЧИ
              </h3>
              <span className="flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-ink px-1.5 text-xs font-semibold text-white">{tasks.length}</span>
            </div>

            {tasks.length > 0 ? (
              <>
                <div className="hidden gap-4 border-b border-line-soft py-2 pr-3 pl-[50px] font-mono text-[11px] text-muted md:flex">
                  <span className="flex-[1_1_220px]">Задача</span>
                  <span className="flex-[0_0_130px]">Ответственный</span>
                  <span className="flex-[0_0_150px]">Срок</span>
                </div>
                <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
                  {tasks.map((t, i) => (
                    <li key={i}>
                      <button
                        type="button"
                        onMouseEnter={() => p.onActivate(i)}
                        onFocus={() => p.onActivate(i)}
                        onClick={() => p.onActivate(i)}
                        aria-pressed={p.active === i}
                        aria-label={`Задача ${i + 1}: ${t.title}. Ответственный: ${t.owner ?? "не назван"}. Срок: ${t.due ?? "не назван"}.${t.quote ? " Показать в расшифровке." : ""}`}
                        className={`btn-focus flex w-full flex-wrap items-start gap-x-4 gap-y-2.5 rounded-xl px-3 py-3.5 text-left hover:bg-hl-soft ${
                          p.active === i ? "bg-hl-soft" : ""
                        }`}
                      >
                        <span className="flex size-6 flex-none items-center justify-center rounded-full border-[1.5px] border-ink font-mono text-xs">{i + 1}</span>
                        <span className="flex min-w-0 flex-[1_1_200px] flex-col gap-1.5">
                          <span className="text-base leading-snug font-medium">{t.title}</span>
                          {t.quote && <span className="text-[13px] leading-snug text-muted italic">«{t.quote}»</span>}
                        </span>
                        <span className="flex flex-[0_1_296px] gap-4 pl-10 md:pl-0">
                          <span className="flex min-h-6 min-w-0 flex-[0_1_130px] items-center gap-2 text-sm">
                            {t.owner ? (
                              <>
                                <Person />
                                <span className="font-semibold">{t.owner}</span>
                              </>
                            ) : (
                              <span className="text-faint">
                                <span className="md:hidden">кто: </span>не назван
                              </span>
                            )}
                          </span>
                          <span className="flex min-h-6 min-w-0 flex-[0_1_150px] items-center gap-2 text-sm">
                            {t.due ? (
                              <>
                                <Calendar />
                                <span className="font-semibold">{t.due}</span>
                              </>
                            ) : (
                              <span className="text-faint">
                                <span className="md:hidden">срок: </span>не назван
                              </span>
                            )}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="mk-in mt-2.5 ml-1.5 flex items-end gap-3" aria-live="polite">
                  <Marker mood={act ? (act.quote ? "point" : "shrug") : "joy"} size={56} className="mk-bob" />
                  <Bubble className="max-w-[380px]">
                    {act
                      ? act.quote
                        ? `Вот она! Подсветил в расшифровке фразу, из которой взял задачу ${p.active + 1}.`
                        : `Для задачи ${p.active + 1} я не нашёл точную фразу в тексте. Проверьте её глазами.`
                      : "Готово! Наведи на любую задачу или нажми на неё, и я подсвечу, где о ней сказали."}
                  </Bubble>
                </div>
              </>
            ) : (
              <div className="flex items-start gap-4 rounded-[14px] border border-dashed border-edge p-6">
                <Marker mood="shrug" size={56} className="mk-in" />
                <div className="flex flex-col gap-1">
                  <p className="m-0 text-[17px] font-semibold">Задач на встрече не обсуждали</p>
                  <p className="m-0 text-sm leading-normal text-muted">
                    Я перечитал внимательно: никто не взял на себя работу и не получил её. Похоже, просто обменялись новостями. Это не ошибка.
                  </p>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </section>
  );
}
