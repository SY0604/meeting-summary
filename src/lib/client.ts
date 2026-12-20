import { SummaryResultSchema, type ApiErrorCode, type SummaryResult } from "./schema";

export type ClientErrorCode = ApiErrorCode | "network" | "client_timeout";

export type SummarizeOutcome =
  | { ok: true; data: SummaryResult }
  | { ok: false; code: ClientErrorCode; message: string }
  | { ok: false; code: "aborted"; message: string };

/** Клиент ждёт чуть дольше сервера, чтобы получить от него понятную ошибку, а не обрыв. */
const CLIENT_TIMEOUT_MS = 65_000;

export async function requestSummary(text: string, signal: AbortSignal): Promise<SummarizeOutcome> {
  const timeout = AbortSignal.timeout(CLIENT_TIMEOUT_MS);
  const combined = AbortSignal.any([signal, timeout]);
  let res: Response;
  try {
    res = await fetch("/api/summarize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
      signal: combined,
    });
  } catch {
    if (signal.aborted) return { ok: false, code: "aborted", message: "" };
    if (timeout.aborted) return { ok: false, code: "client_timeout", message: "Сервер не ответил вовремя." };
    return { ok: false, code: "network", message: "Нет связи с сервером." };
  }

  let json: unknown;
  try {
    json = await res.json();
  } catch {
    return { ok: false, code: "upstream", message: `Сервер ответил ошибкой ${res.status}.` };
  }

  if (!res.ok) {
    const err = (json as { error?: { code?: ClientErrorCode; message?: string } })?.error;
    return { ok: false, code: err?.code ?? "upstream", message: err?.message ?? `Ошибка ${res.status}.` };
  }

  const parsed = SummaryResultSchema.safeParse(json);
  if (!parsed.success) return { ok: false, code: "invalid_output", message: "Сервер вернул ответ в неожиданном формате." };
  return { ok: true, data: parsed.data };
}

/** Заголовок и пояснение для экрана ошибки. Пишем, что случилось и что делать. */
export function describeError(code: ClientErrorCode, fallback: string): { title: string; text: string; retry: boolean } {
  switch (code) {
    case "network":
      return { title: "Нет связи с сервером", text: "Похоже, пропал интернет. Проверьте подключение и попробуйте ещё раз — текст встречи на месте.", retry: true };
    case "timeout":
    case "client_timeout":
      return { title: "Модель не ответила вовремя", text: "Такое бывает при высокой нагрузке. Это временно: текст остался слева, отправим его ещё раз одной кнопкой.", retry: true };
    case "rate_limited":
      return { title: "Слишком много запросов", text: "Сервис просит немного подождать. Попробуйте через минуту — текст никуда не денется.", retry: true };
    case "invalid_output":
      return { title: "Модель ответила невнятно", text: "Ответ пришёл в неожиданном формате, и мы не стали показывать сомнительный итог. Обычно повторная попытка помогает.", retry: true };
    case "refused":
      return { title: "Модель не стала обрабатывать текст", text: "Возможно, в тексте есть что-то, что модель посчитала недопустимым. Проверьте текст и попробуйте ещё раз.", retry: true };
    case "not_configured":
      return { title: "Сервис не настроен", text: "На сервере нет рабочего ключа API. Это проблема на нашей стороне, повтор не поможет, пока её не исправят.", retry: true };
    case "too_long":
    case "empty_input":
    case "bad_request":
      return { title: "Не получилось отправить текст", text: fallback, retry: false };
    default:
      return { title: "Не получилось составить итог", text: "Сервис модели временно недоступен. Это проблема на нашей стороне. Текст встречи остался слева, отправим его ещё раз одной кнопкой.", retry: true };
  }
}

export function formatForCopy(r: SummaryResult): string {
  const lines = ["Резюме встречи", r.summary, "", "Задачи"];
  if (!r.tasks.length) lines.push("Задач на встрече не обсуждали.");
  r.tasks.forEach((t, i) => {
    const meta = [t.owner && `ответственный: ${t.owner}`, t.due && `срок: ${t.due}`].filter(Boolean).join(", ");
    lines.push(`${i + 1}. ${t.title}${meta ? ` (${meta})` : ""}`);
  });
  return lines.join("\n");
}
