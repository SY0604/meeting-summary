import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ModelOutput } from "@/lib/schema";

// Подменяем только вызов модели, остальное — настоящий код маршрута.
let impl: (t: string) => Promise<ModelOutput> = async () => ({ summary: "", tasks: [] });
let calls = 0;
vi.mock("@/lib/llm", async () => {
  const actual = await vi.importActual<typeof import("@/lib/llm")>("@/lib/llm");
  return {
    ...actual,
    callModel: (t: string) => {
      calls++;
      return impl(t);
    },
  };
});

const { POST } = await import("@/app/api/summarize/route");
const { SummarizeError } = await import("@/lib/llm");

function post(body: unknown) {
  return POST(new Request("http://x/api/summarize", { method: "POST", body: JSON.stringify(body) }));
}

describe("POST /api/summarize", () => {
  beforeEach(() => {
    calls = 0;
  });

  it("пустой текст и пробелы — 400, модель не вызывается", async () => {
    for (const text of ["", "   \n\t "]) {
      const res = await post({ text });
      expect(res.status).toBe(400);
      expect((await res.json()).error.code).toBe("empty_input");
    }
    expect(calls).toBe(0);
  });

  it("слишком длинный текст — 413", async () => {
    const res = await post({ text: "а".repeat(60_001) });
    expect(res.status).toBe(413);
    expect(calls).toBe(0);
  });

  it("возвращает резюме и задачи", async () => {
    impl = async () => ({
      summary: "Итог",
      tasks: [{ title: "Подготовить макет", owner: "Аня", due: null, quote: "Аня подготовит макет" }],
    });
    const res = await post({ text: "Аня подготовит макет." });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      summary: "Итог",
      tasks: [{ title: "Подготовить макет", owner: "Аня", due: null, quote: "Аня подготовит макет" }],
    });
  });

  it("ошибка модели превращается в понятный код", async () => {
    impl = async () => {
      throw new SummarizeError("timeout", 504, "Модель не ответила вовремя.");
    };
    const res = await post({ text: "Текст" });
    expect(res.status).toBe(504);
    expect(await res.json()).toEqual({ error: { code: "timeout", message: "Модель не ответила вовремя." } });
  });
});
