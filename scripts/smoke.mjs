// Проверка на живой модели: node scripts/smoke.mjs [http://localhost:3000]
// Отправляет три примера и проверяет главные правила задания.
const base = process.argv[2] || "http://localhost:3000";

const cases = [
  {
    name: "Пример из задания: пятница — не срок задач",
    text: "Договорились выпустить первую версию в пятницу. Аня подготовит макет, Борис проверит форму.",
    check: (r) =>
      r.tasks.length === 2 &&
      r.tasks.every((t) => t.due === null) &&
      r.tasks.some((t) => t.owner === "Аня") &&
      r.tasks.some((t) => t.owner === "Борис"),
  },
  {
    name: "Встреча без задач",
    text: "Обсудили итоги квартала: выручка выросла на 12%, отток клиентов остался на прежнем уровне. Аня рассказала, что интересного было на конференции. Решений сегодня не принимали.",
    check: (r) => r.tasks.length === 0,
  },
  {
    name: "«Кто-то должен» — без ответственного",
    text: "Олег: И кто-то должен проверить цели в аналитике, похоже, они слетели после релиза.\nМаша: До среды сокращу форму до трёх полей.",
    check: (r) =>
      r.tasks.some((t) => t.owner === null && /аналитик/i.test(t.title)) &&
      r.tasks.some((t) => t.owner === "Маша" && /сред/i.test(t.due ?? "")),
  },
];

let failed = 0;
for (const c of cases) {
  const t0 = Date.now();
  const res = await fetch(`${base}/api/summarize`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: c.text }),
  });
  const json = await res.json();
  const ok = res.ok && c.check(json);
  if (!ok) failed++;
  console.log(`${ok ? "✓" : "✗"} ${c.name} (${Date.now() - t0} мс)`);
  if (!ok) console.log(JSON.stringify(json, null, 2));
}
process.exit(failed ? 1 : 0);
