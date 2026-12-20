import { describe, expect, it } from "vitest";
import { findQuote } from "@/lib/quote";

const text = "Маша: Думаю, мешает форма заявки, в ней семь полей. До среды сокращу её до трёх.";

describe("findQuote", () => {
  it("находит дословную цитату и возвращает её позицию", () => {
    const r = findQuote(text, "До среды сокращу её до трёх")!;
    expect(text.slice(r.start, r.end)).toBe("До среды сокращу её до трёх");
  });

  it("не обращает внимания на кавычки, регистр, ё и лишние пробелы", () => {
    const r = findQuote(text, "«до  среды сокращу ее до трех.»")!;
    expect(text.slice(r.start, r.end)).toBe("До среды сокращу её до трёх");
  });

  it("возвращает null для цитаты, которой нет в тексте", () => {
    expect(findQuote(text, "Маша сделает дизайн")).toBeNull();
    expect(findQuote(text, "")).toBeNull();
  });
});
