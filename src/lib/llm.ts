import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { mockModel } from "./mock";
import { SYSTEM_PROMPT, userMessage } from "./prompt";
import { ModelOutputSchema, type ApiErrorCode, type ModelOutput } from "./schema";

export const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";

/** Ошибка с кодом, который понимает клиент. */
export class SummarizeError extends Error {
  constructor(
    public code: ApiErrorCode,
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

let client: Anthropic | null = null;
function getClient(): Anthropic {
  // Таймаут меньше лимита функции на Vercel (60 с), один повтор при сетевом сбое.
  client ??= new Anthropic({ timeout: 45_000, maxRetries: 1 });
  return client;
}

/** Вызывает модель и возвращает ответ, уже проверенный по Zod-схеме. */
export async function callModel(transcript: string): Promise<ModelOutput> {
  const mock = process.env.MOCK_LLM;
  if (mock === "error") throw new SummarizeError("upstream", 502, "Демо-режим: имитация сбоя сервиса.");
  if (mock) return mockModel(transcript);

  if (!process.env.ANTHROPIC_API_KEY) {
    throw new SummarizeError("not_configured", 500, "Сервис не настроен: на сервере нет ключа API.");
  }

  let response;
  try {
    response = await getClient().beta.messages.parse({
      model: MODEL,
      max_tokens: 8000,
      // Если модель откажется отвечать (срабатывание фильтров), запрос сам уйдёт на запасную модель.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium", format: betaZodOutputFormat(ModelOutputSchema) },
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: userMessage(transcript) }],
    });
  } catch (err) {
    throw mapApiError(err);
  }

  if (response.stop_reason === "refusal") {
    throw new SummarizeError("refused", 422, "Модель отказалась обрабатывать этот текст.");
  }
  if (response.stop_reason === "max_tokens") {
    throw new SummarizeError("invalid_output", 502, "Ответ модели оказался слишком длинным и оборвался.");
  }
  const parsed = ModelOutputSchema.safeParse(response.parsed_output);
  if (!parsed.success) {
    throw new SummarizeError("invalid_output", 502, "Модель вернула ответ в неожиданном формате.");
  }
  return parsed.data;
}

function mapApiError(err: unknown): SummarizeError {
  if (err instanceof Anthropic.APIConnectionTimeoutError) {
    return new SummarizeError("timeout", 504, "Модель не ответила вовремя.");
  }
  if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) {
    return new SummarizeError("not_configured", 500, "Сервис не настроен: ключ API не подходит.");
  }
  if (err instanceof Anthropic.RateLimitError) {
    return new SummarizeError("rate_limited", 429, "Слишком много запросов. Подождите минуту.");
  }
  if (err instanceof Anthropic.APIConnectionError) {
    return new SummarizeError("upstream", 502, "Не удалось связаться с моделью.");
  }
  if (err instanceof Anthropic.APIError) {
    // 529 — перегрузка API, 5xx — временный сбой.
    return new SummarizeError("upstream", 502, "Сервис модели временно недоступен.");
  }
  if (err instanceof Error && (err instanceof SyntaxError || err.name.includes("Zod") || /pars/i.test(err.message))) {
    // SDK не смог разобрать JSON модели.
    return new SummarizeError("invalid_output", 502, "Модель вернула ответ в неожиданном формате.");
  }
  return new SummarizeError("upstream", 500, "Непредвиденная ошибка на сервере.");
}
