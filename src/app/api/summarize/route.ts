import { NextResponse } from "next/server";
import { callModel, MODEL, SummarizeError } from "@/lib/llm";
import { postprocess } from "@/lib/postprocess";
import { MAX_TRANSCRIPT_CHARS, SummarizeRequestSchema, type ApiError, type ApiErrorCode, type SummaryResult } from "@/lib/schema";

// Запас по времени на ответ модели (лимит функции на Vercel).
export const maxDuration = 60;

function fail(code: ApiErrorCode, status: number, message: string) {
  return NextResponse.json<ApiError>({ error: { code, message } }, { status });
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail("bad_request", 400, "Запрос должен быть в формате JSON.");
  }

  // Сервер проверяет ввод сам, даже если клиент уже проверил: клиенту доверять нельзя.
  const input = SummarizeRequestSchema.safeParse(body);
  if (!input.success) {
    const raw = (body as { text?: unknown } | null)?.text;
    if (typeof raw === "string" && raw.trim().length > MAX_TRANSCRIPT_CHARS) {
      return fail("too_long", 413, input.error.issues[0].message);
    }
    return fail("empty_input", 400, input.error.issues[0]?.message ?? "Вставьте текст встречи.");
  }

  const text = input.data.text;
  const started = Date.now();
  try {
    const output = await callModel(text);
    const result = postprocess(output, text);
    console.info(`[summarize] ok model=${MODEL} chars=${text.length} tasks=${result.tasks.length} ms=${Date.now() - started}`);
    return NextResponse.json<SummaryResult>(result);
  } catch (err) {
    if (err instanceof SummarizeError) {
      console.warn(`[summarize] ${err.code} ms=${Date.now() - started}`, err.cause ?? "");
      return fail(err.code, err.status, err.message);
    }
    console.error("[summarize] unexpected", err);
    return fail("upstream", 500, "Непредвиденная ошибка на сервере.");
  }
}
