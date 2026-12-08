import { useState, type FormEvent } from "react";
import { Eye, EyeOff, Save } from "lucide-react";
import { Link } from "react-router-dom";
import { actions, useDB } from "../../store";
import { HOME_BLOCK_DEFINITIONS, normalizeHomeBlocks } from "../../data/homeBlocks";
import SortableList from "./SortableList";

export default function HomeBlocksPanel() {
  const db = useDB();
  const [draft, setDraft] = useState(() => normalizeHomeBlocks(db.homeBlocks));
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const save = (event: FormEvent) => {
    event.preventDefault();
    setError("");
    try {
      actions.saveHomeBlocks(draft);
      setSaved(true);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Не удалось сохранить расположение блоков."); }
  };

  return (
    <form onSubmit={save} className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-black uppercase">Блоки главной страницы</h1>
          <p className="mt-2 text-xs leading-relaxed text-zinc-500">Меняйте порядок секций сайта, а не меню шапки или меню админки.</p>
        </div>
        <button type="button" onClick={() => { if (confirm("Вернуть стандартный порядок в редакторе? Для применения нужно сохранить.")) { setDraft(normalizeHomeBlocks(undefined)); setSaved(false); } }} className="rounded-lg border border-line px-4 py-2 text-xs text-zinc-400 hover:text-neon">Стандартный порядок</button>
      </div>
      <p className="text-sm leading-relaxed text-zinc-400">Зажмите ручку слева и перетащите блок между соседними строками. Стрелки работают и на телефоне. Шапка, первый экран и подвал закреплены. Скрытие блока не удаляет его содержимое.</p>

      <SortableList
        items={draft}
        lockedIds={["hero"]}
        label="Порядок блоков главной страницы"
        onChange={(items) => { setDraft(normalizeHomeBlocks(items.map((block, index) => ({ ...block, order: index + 1 })))); setSaved(false); }}
        renderItem={(block, index) => {
          const definition = HOME_BLOCK_DEFINITIONS.find((item) => item.id === block.id)!;
          return (
            <div className="flex min-h-14 items-center justify-between gap-4 py-2">
              <div className="flex min-w-0 items-start gap-4">
                <span className="font-display pt-0.5 text-sm font-bold text-neon">{String(index + 1).padStart(2, "0")}</span>
                <div className="min-w-0">
                  <h2 className={`text-sm font-bold ${block.hidden ? "text-zinc-500" : "text-zinc-200"}`}>{definition.title}</h2>
                  <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">{definition.hint}</p>
                  {block.hidden && <p className="mt-1 text-[10px] font-semibold uppercase text-zinc-600">Скрыт на сайте</p>}
                </div>
              </div>
              {!definition.locked && <button type="button" onClick={() => { setDraft((current) => current.map((item) => item.id === block.id ? { ...item, hidden: !item.hidden } : item)); setSaved(false); }} className="flex shrink-0 items-center gap-2 rounded-lg p-2 text-xs text-zinc-400 hover:bg-white/5 hover:text-neon" aria-label={`${block.hidden ? "Показать" : "Скрыть"} блок ${definition.title}`} aria-pressed={!block.hidden}>{block.hidden ? <EyeOff size={17} /> : <Eye size={17} />}<span className="hidden sm:block">{block.hidden ? "Показать" : "Скрыть"}</span></button>}
            </div>
          );
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4 text-xs text-zinc-500">
        <span>Видимых секций: {draft.filter((block) => !block.hidden).length}</span>
        <Link to="/" target="_blank" rel="noreferrer" className="text-neon hover:underline">Открыть главную в новой вкладке</Link>
      </div>
      <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-[#0a1214]/95 p-4 backdrop-blur">
        <p role="status" className={`text-xs ${error ? "text-red-400" : saved ? "text-neon" : "text-zinc-500"}`}>{error || (saved ? "Расположение блоков сохранено." : "Порядок и видимость применяются после сохранения.")}</p>
        <button type="submit" className="btn-neon flex items-center gap-2 rounded-lg px-5 py-3 text-xs"><Save size={15} /> Сохранить изменения</button>
      </div>
    </form>
  );
}