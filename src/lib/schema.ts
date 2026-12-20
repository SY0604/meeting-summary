import { z } from "zod";

/** Лимит на длину расшифровки: около 2 часов разговора. */
export const MAX_TRANSCRIPT_CHARS = 60_000;

/** Тело запроса от клиента к /api/summarize. */
export const SummarizeRequestSchema = z.object({
  text: z
    .string({ error: "Нужен текст встречи." })
    .trim()
    .min(1, { error: "Вставьте текст встречи: поле пустое." })
    .max(MAX_TRANSCRIPT_CHARS, {
      error: `Текст слишком длинный. Максимум ${MAX_TRANSCRIPT_CHARS.toLocaleString("ru-RU")} символов.`,
    }),
});

/**
 * Что мы просим вернуть у модели (structured output).
 * owner и due — null, если на встрече их не назвали. Это главное правило задания.
 */
export const ModelTaskSchema = z.object({
  title: z.string().describe("Что нужно сделать, начиная с глагола в инфинитиве."),
  owner: z
    .string()
    .nullable()
    .describe("Имя ответственного, только если его прямо назвали на встрече. Иначе null."),
  due: z
    .string()
    .nullable()
    .describe(
      "Срок именно этой задачи, только если его прямо назвали для неё. Иначе null. Даты других событий сюда не относятся.",
    ),
  quote: z
    .string()
    .describe("Дословная цитата из расшифровки, из которой взята задача. Без изменений и без кавычек."),
});

export const ModelOutputSchema = z.object({
  summary: z.string().describe("Краткое резюме встречи, 1–3 предложения."),
  tasks: z.array(ModelTaskSchema).describe("Задачи. Пустой массив, если задач не обсуждали."),
});

export type ModelOutput = z.infer<typeof ModelOutputSchema>;

/** Задача в ответе API клиенту: quote может стать null, если цитату не нашли в тексте. */
export const TaskSchema = z.object({
  title: z.string().min(1),
  owner: z.string().min(1).nullable(),
  due: z.string().min(1).nullable(),
  quote: z.string().min(1).nullable(),
});

export const SummaryResultSchema = z.object({
  summary: z.string().min(1),
  tasks: z.array(TaskSchema),
});

export type Task = z.infer<typeof TaskSchema>;
export type SummaryResult = z.infer<typeof SummaryResultSchema>;

export type ApiErrorCode =
  | "empty_input"
  | "too_long"
  | "bad_request"
  | "not_configured"
  | "rate_limited"
  | "timeout"
  | "upstream"
  | "invalid_output"
  | "refused";

export type ApiError = { error: { code: ApiErrorCode; message: string } };
