"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { describeError, formatForCopy, requestSummary } from "@/lib/client";
import { findQuote } from "@/lib/quote";
import { MAX_TRANSCRIPT_CHARS, type SummaryResult } from "@/lib/schema";
import { parseTranscript, speakersOf } from "@/lib/transcript";
import { Header } from "./Header";
import { ResultPanel } from "./ResultPanel";
import { TranscriptPanel, type Phase } from "./TranscriptPanel";

const TOUR_KEY = "itog:tour-done";
const DRAFT_KEY = "itog:draft";

/**
 * Тур Маркера: 0 — приветствие, 1–3 — шаги, 4 — выключен.
 * Пока не знаем, видел ли человек тур (до чтения localStorage), держим -1 и ничего не показываем.
 */
type Tour = -1 | 0 | 1 | 2 | 3 | 4;

export function App() {
  const [text, setText] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [invalidReason, setInvalidReason] = useState<"empty" | "too_long" | null>(null);
  const [result, setResult] = useState<SummaryResult | null>(null);
  const [error, setError] = useState<ReturnType<typeof describeError> | null>(null);
  const [active, setActive] = useState(-1);
  const [tour, setTour] = useState<Tour>(-1);
  const [copied, setCopied] = useState(false);
  const [slow, setSlow] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  /** Текст, по которому построен текущий итог: подсветка считается по нему. */
  const [resultText, setResultText] = useState("");

  // Восстанавливаем черновик и состояние тура после перезагрузки страницы.
  useEffect(() => {
    const draft = localStorage.getItem(DRAFT_KEY);
    const seen = localStorage.getItem(TOUR_KEY) === "1";
    // eslint-disable-next-line react-hooks/set-state-in-effect -- читаем localStorage только на клиенте
    if (draft) setText(draft);
    setTour(seen ? 4 : 0);
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      if (text) localStorage.setItem(DRAFT_KEY, text);
      else localStorage.removeItem(DRAFT_KEY);
    }, 300);
    return () => clearTimeout(id);
  }, [text]);

  const lines = useMemo(() => parseTranscript(text), [text]);
  const sources = useMemo(
    () => (result ? result.tasks.map((t) => (t.quote ? findQuote(resultText, t.quote) : null)) : []),
    [result, resultText],
  );

  const endTour = useCallback(() => {
    setTour(4);
    localStorage.setItem(TOUR_KEY, "1");
  }, []);

  const submit = useCallback(async () => {
    if (phase === "loading") return;
    // Проверка на клиенте: пустой текст не отправляем на сервер вообще.
    if (!text.trim()) {
      setInvalidReason("empty");
      setPhase("invalid");
      textareaRef.current?.focus();
      return;
    }
    if (text.trim().length > MAX_TRANSCRIPT_CHARS) {
      setInvalidReason("too_long");
      setPhase("invalid");
      return;
    }
    if (tour >= 0 && tour < 4) endTour();

    const controller = new AbortController();
    abortRef.current = controller;
    const sent = text;
    setPhase("loading");
    setError(null);
    setActive(-1);
    setCopied(false);
    setSlow(false);
    const slowTimer = setTimeout(() => setSlow(true), 15_000);

    const outcome = await requestSummary(sent, controller.signal);
    clearTimeout(slowTimer);
    if (abortRef.current !== controller) return; // уже ушёл новый запрос
    abortRef.current = null;

    if (outcome.ok) {
      setResult(outcome.data);
      setResultText(sent);
      setPhase("done");
    } else if (outcome.code === "aborted") {
      setPhase("idle");
    } else {
      setError(describeError(outcome.code, outcome.message));
      setPhase("error");
    }
  }, [phase, text, tour, endTour]);

  const cancel = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  // Отмена запроса при уходе со страницы.
  useEffect(() => () => abortRef.current?.abort(), []);

  const onText = (v: string) => {
    setText(v);
    if (phase === "invalid") setPhase("idle");
    if (tour === 1 && v.trim()) setTour(2);
  };

  const fillText = (v: string) => {
    setText(v);
    setPhase("idle");
    setActive(-1);
    if (tour === 1) setTour(2);
  };

  const paste = async () => {
    try {
      const t = await navigator.clipboard.readText();
      if (t.trim()) fillText(t);
      else textareaRef.current?.focus();
    } catch {
      // Браузер не дал доступ к буферу: просто ставим курсор в поле, Ctrl+V сработает.
      textareaRef.current?.focus();
    }
  };

  const copy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(formatForCopy(result));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* без доступа к буферу кнопка просто не меняет подпись */
    }
  };

  const reset = () => {
    abortRef.current?.abort();
    setText("");
    setResult(null);
    setError(null);
    setActive(-1);
    setPhase("idle");
    setTimeout(() => textareaRef.current?.focus(), 0);
  };

  const edit = () => {
    setActive(-1);
    setPhase("idle");
    setTimeout(() => textareaRef.current?.focus(), 0);
  };

  const shownText = phase === "done" ? resultText : text;
  const idle = phase === "idle" || phase === "invalid";
  const tourShown: Tour = idle ? tour : -1;

  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <Header
        showTips={idle && tour === 4}
        onTips={() => {
          setTour(1);
          setPhase("idle");
        }}
        onNew={reset}
      />
      <main className="mx-auto box-border flex w-full max-w-[1440px] flex-1 flex-wrap items-stretch gap-5 p-3 sm:p-5">
        <TranscriptPanel
          text={shownText}
          phase={phase}
          invalidReason={invalidReason}
          tour={tourShown}
          sources={sources}
          active={active}
          onActivate={setActive}
          onText={onText}
          onSubmit={submit}
          onEdit={edit}
          onPaste={paste}
          onExample={fillText}
          onNext={() => (tour >= 3 ? endTour() : setTour((tour + 1) as Tour))}
          onSkip={endTour}
          textareaRef={textareaRef}
        />
        <ResultPanel
          phase={phase}
          result={result}
          error={error}
          tour={tourShown}
          active={active}
          copied={copied}
          slow={slow}
          lineCount={lines.length}
          speakerCount={speakersOf(lines).length}
          onActivate={setActive}
          onRetry={submit}
          onCancel={cancel}
          onCopy={copy}
          onTour={() => setTour(1)}
          onNext={() => (tour >= 3 ? endTour() : setTour((tour + 1) as Tour))}
          onSkip={endTour}
        />
      </main>
    </div>
  );
}
