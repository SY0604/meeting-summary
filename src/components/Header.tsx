import { Marker } from "./Marker";

export function Header({ showTips, onTips, onNew }: { showTips: boolean; onTips: () => void; onNew: () => void }) {
  return (
    <header className="border-b border-line bg-bar">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-3.5 px-6 py-3.5">
        <span className="hl-logo px-[3px] text-[21px] font-bold tracking-[-0.02em]">Итог</span>
        <span className="hidden font-mono text-xs text-muted md:inline">резюме и задачи из расшифровки встречи</span>
        <span className="ml-auto flex items-center gap-2">
          {showTips && (
            <button
              type="button"
              onClick={onTips}
              aria-label="Подсказки от Маркера"
              className="btn-focus mk-in flex min-h-10 items-center gap-1.5 rounded-[10px] border border-edge pr-3 pl-1.5 text-sm hover:bg-hl-soft"
            >
              <Marker mood="hello" size={26} />
              <span className="hidden sm:inline">Подсказки</span>
            </button>
          )}
          <button
            type="button"
            onClick={onNew}
            className="btn-focus flex min-h-10 items-center gap-2 rounded-[10px] border border-edge px-3.5 text-sm font-medium hover:bg-paper"
          >
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
            Новая встреча
          </button>
        </span>
      </div>
    </header>
  );
}
