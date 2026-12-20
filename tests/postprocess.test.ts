import { describe, expect, it } from "vitest";
import { ownerMentioned, postprocess } from "@/lib/postprocess";
import { ModelOutputSchema, SummaryResultSchema } from "@/lib/schema";

const text = "Договорились выпустить первую версию в пятницу. Аня подготовит макет, Борис проверит форму.";

describe("postprocess", () => {
  it("пример из задания: без сроков, ответственные на месте", () => {
    const out = postprocess(
      {
        summary: " Команда договорилась выпустить первую версию в пятницу. ",
        tasks: [
          { title: "Подготовить макет", owner: "Аня", due: null, quote: "Аня подготовит макет" },
          { title: "Проверить форму", owner: "Борис", due: null, quote: "Борис проверит форму" },
        ],
      },
      text,
    );
    expect(SummaryResultSchema.parse(out)).toEqual({
      summary: "Команда договорилась выпустить первую версию в пятницу.",
      tasks: [
        { title: "Подготовить макет", owner: "Аня", due: null, quote: "Аня подготовит макет" },
        { title: "Проверить форму", owner: "Борис", due: null, quote: "Борис проверит форму" },
      ],
    });
  });

  it("убирает выдуманного ответственного и цитату, которой нет в тексте", () => {
    const out = postprocess(
      { summary: "s", tasks: [{ title: "Подготовить макет", owner: "Катя", due: "", quote: "Катя сделает макет" }] },
      text,
    );
    expect(out.tasks[0]).toEqual({ title: "Подготовить макет", owner: null, due: null, quote: null });
  });

  it("превращает «не назван» и пустые строки в null", () => {
    const out = postprocess(
      { summary: "s", tasks: [{ title: "Проверить форму", owner: "не назван", due: "  ", quote: "Борис проверит форму" }] },
      text,
    );
    expect(out.tasks[0].owner).toBeNull();
    expect(out.tasks[0].due).toBeNull();
  });

  it("встреча без задач — пустой список, а не ошибка", () => {
    expect(postprocess({ summary: "Обменялись новостями.", tasks: [] }, "Обменялись новостями.").tasks).toEqual([]);
  });
});

describe("ownerMentioned", () => {
  it("узнаёт имя в другом падеже", () => {
    expect(ownerMentioned("Аня", "Поручили Ане подготовить макет")).toBe(true);
    expect(ownerMentioned("Борис", "Борису нужно проверить форму")).toBe(true);
    expect(ownerMentioned("Катя", "Поручили Ане подготовить макет")).toBe(false);
  });
});

describe("ModelOutputSchema", () => {
  it("не пропускает ответ без обязательных полей", () => {
    expect(ModelOutputSchema.safeParse({ summary: "s" }).success).toBe(false);
    expect(ModelOutputSchema.safeParse({ summary: "s", tasks: [{ title: "t", quote: "q" }] }).success).toBe(false);
  });
});
