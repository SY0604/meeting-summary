/**
 * Маркер — помощник-текстовыделитель. Шесть настроений под разные состояния экрана.
 * Нарисован по макету «Итог v3 · Маркер».
 */
export type Mood = "hello" | "think" | "joy" | "sad" | "point" | "shrug";

export function Marker({ mood = "hello", size = 96, className = "" }: { mood?: Mood; size?: number; className?: string }) {
  const h = Math.round((size * 88) / 72);
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 72 88"
      width={size}
      height={h}
      fill="none"
      stroke="#17181A"
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 overflow-visible ${className}`}
    >
      {(mood === "think" || mood === "sad") && (
        <>
          <path d="M16 46 q-7 4 -7 12" />
          <path d="M56 46 q7 4 7 12" />
        </>
      )}
      {mood === "hello" && (
        <>
          <path d="M16 46 q-7 4 -7 12" />
          <path className="mk-wave" d="M56 42 q9 -4 10 -16" style={{ transformOrigin: "56px 42px" }} />
        </>
      )}
      {mood === "joy" && (
        <>
          <path d="M16 40 q-9 -4 -10 -16" />
          <path d="M56 40 q9 -4 10 -16" />
        </>
      )}
      {mood === "point" && (
        <>
          <path d="M16 46 q-7 4 -7 12" />
          <path d="M56 42 h13" />
          <path d="M66 38 l4 4 -4 4" />
        </>
      )}
      {mood === "shrug" && (
        <>
          <path d="M16 44 q-8 -1 -10 -8" />
          <path d="M56 44 q8 -1 10 -8" />
        </>
      )}

      <path d="M24 66 h24 l-5 14 q-7 3 -14 0 z" fill="#FFD21F" />
      <path d="M29 80 q7 3 14 0" strokeWidth={4} />
      <rect x="16" y="8" width="40" height="60" rx="13" fill="#FFE066" />
      <path d="M16 52 h40" strokeWidth={2.5} />
      <path d="M16 57 h40" strokeWidth={2.5} />
      <path d="M30 8 v-4 h12 v4" fill="#17181A" />
      <ellipse cx="23" cy="36" rx="3.5" ry="2.2" fill="#F4A28C" stroke="none" opacity={0.8} />
      <ellipse cx="49" cy="36" rx="3.5" ry="2.2" fill="#F4A28C" stroke="none" opacity={0.8} />

      {(mood === "hello" || mood === "point" || mood === "shrug") && (
        <g className="mk-blink" style={{ transformOrigin: "36px 28px" }}>
          <ellipse cx="29" cy="28" rx="2.8" ry="3.6" fill="#17181A" stroke="none" />
          <ellipse cx="43" cy="28" rx="2.8" ry="3.6" fill="#17181A" stroke="none" />
        </g>
      )}
      {mood === "think" && (
        <g className="mk-blink" style={{ transformOrigin: "36px 26px" }}>
          <ellipse cx="30" cy="25.5" rx="2.8" ry="3.4" fill="#17181A" stroke="none" />
          <ellipse cx="44" cy="25.5" rx="2.8" ry="3.4" fill="#17181A" stroke="none" />
        </g>
      )}
      {mood === "joy" && (
        <>
          <path d="M25.5 29 q3.5 -5 7 0" />
          <path d="M39.5 29 q3.5 -5 7 0" />
        </>
      )}
      {mood === "sad" && (
        <>
          <path d="M23 24 l7 -3" strokeWidth={2.5} />
          <path d="M49 24 l-7 -3" strokeWidth={2.5} />
          <ellipse cx="29" cy="29" rx="2.6" ry="3.2" fill="#17181A" stroke="none" />
          <ellipse cx="43" cy="29" rx="2.6" ry="3.2" fill="#17181A" stroke="none" />
        </>
      )}

      {(mood === "hello" || mood === "point") && <path d="M31 38 q5 5 10 0" strokeWidth={2.6} />}
      {mood === "joy" && <path d="M30 37 q6 9 12 0 z" fill="#17181A" strokeWidth={2.4} />}
      {(mood === "think" || mood === "shrug") && <path d="M32 40 h8" strokeWidth={2.6} />}
      {mood === "sad" && <path d="M31 41 q5 -5 10 0" strokeWidth={2.6} />}
    </svg>
  );
}
