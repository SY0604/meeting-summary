import { describe, expect, it } from "vitest";
import { parseTranscript, plural, speakersOf } from "@/lib/transcript";

describe("parseTranscript", () => {
  it("делит реплики по участникам и сохраняет позицию в тексте", () => {
    const text = "Олег: Привет.\n\nМаша: До среды сокращу форму.";
    const lines = parseTranscript(text);
    expect(lines.map((l) => l.speaker)).toEqual(["Олег", "Маша"]);
    expect(text.slice(lines[1].start, lines[1].start + lines[1].body.length)).toBe("До среды сокращу форму.");
    expect(speakersOf(lines)).toEqual(["Олег", "Маша"]);
  });

  it("без имён делит текст на предложения", () => {
    const text = "Договорились выпустить первую версию в пятницу. Аня подготовит макет, Борис проверит форму.";
    const lines = parseTranscript(text);
    expect(lines.map((l) => l.body)).toEqual([
      "Договорились выпустить первую версию в пятницу.",
      "Аня подготовит макет, Борис проверит форму.",
    ]);
    expect(text.slice(lines[1].start, lines[1].start + lines[1].body.length)).toBe(lines[1].body);
  });
});

describe("plural", () => {
  it("склоняет по-русски", () => {
    expect([1, 2, 5, 11, 21, 22, 112].map((n) => plural(n, "задача", "задачи", "задач"))).toEqual([
      "задача", "задачи", "задач", "задач", "задача", "задачи", "задач",
    ]);
  });
});
