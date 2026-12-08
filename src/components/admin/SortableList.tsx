import { useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, GripVertical, Lock } from "lucide-react";

export default function SortableList<T extends { id: string }>({ items, onChange, renderItem, label, lockedIds = [] }: {
  items: T[];
  onChange: (items: T[]) => void;
  renderItem: (item: T, index: number) => ReactNode;
  label: string;
  lockedIds?: string[];
}) {
  const [dragId, setDragId] = useState<string | null>(null);
  const [target, setTarget] = useState<{ id: string; after: boolean } | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const move = (sourceId: string, targetId: string, after: boolean) => {
    if (sourceId === targetId || lockedIds.includes(sourceId) || lockedIds.includes(targetId)) return;
    const next = [...items];
    const from = next.findIndex((item) => item.id === sourceId);
    if (from < 0) return;
    const [moving] = next.splice(from, 1);
    const destination = next.findIndex((item) => item.id === targetId);
    if (destination < 0) return;
    next.splice(destination + (after ? 1 : 0), 0, moving);
    onChange(next);
    setAnnouncement(`Порядок изменён. Новая позиция: ${next.findIndex((item) => item.id === sourceId) + 1}.`);
  };

  const moveOne = (index: number, direction: -1 | 1) => {
    const other = items[index + direction];
    if (!other || lockedIds.includes(other.id)) return;
    move(items[index].id, other.id, direction === 1);
  };

  return (
    <>
      <div className="space-y-3" role="list" aria-label={label}>
        {items.map((item, index) => {
          const locked = lockedIds.includes(item.id);
          const indicator = target?.id === item.id && dragId !== item.id && !locked;
          return (
            <div
              key={item.id}
              role="listitem"
              className={`relative rounded-lg border border-line bg-[#080e10] ${dragId === item.id ? "opacity-40" : ""}`}
              onDragOver={(event) => {
                if (!dragId || locked) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
                const box = event.currentTarget.getBoundingClientRect();
                setTarget({ id: item.id, after: event.clientY > box.top + box.height / 2 });
              }}
              onDrop={(event) => {
                event.preventDefault();
                const source = event.dataTransfer.getData("application/x-gsetup-sort") || dragId;
                const box = event.currentTarget.getBoundingClientRect();
                if (source) move(source, item.id, event.clientY > box.top + box.height / 2);
                setDragId(null);
                setTarget(null);
              }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setTarget((current) => current?.id === item.id ? null : current);
              }}
            >
              {indicator && <div className={`pointer-events-none absolute inset-x-0 z-10 h-0.5 bg-neon ${target.after ? "-bottom-2" : "-top-2"}`} />}
              <div className="flex items-start gap-3 p-3 sm:p-4">
                <div className="flex shrink-0 flex-col items-center gap-1 pt-1">
                  {locked ? <span title="Первый экран закреплён" className="p-2 text-zinc-600"><Lock size={15} /></span> : (
                    <button
                      type="button"
                      draggable
                      aria-label={`Перетащить элемент ${index + 1}. Alt и стрелки вверх или вниз меняют порядок.`}
                      title="Перетащите за эту ручку"
                      onDragStart={(event) => {
                        event.dataTransfer.setData("application/x-gsetup-sort", item.id);
                        event.dataTransfer.effectAllowed = "move";
                        setDragId(item.id);
                      }}
                      onDragEnd={() => { setDragId(null); setTarget(null); }}
                      onKeyDown={(event) => {
                        if (event.altKey && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
                          event.preventDefault();
                          moveOne(index, event.key === "ArrowUp" ? -1 : 1);
                        }
                      }}
                      className="cursor-grab rounded p-2 text-zinc-500 hover:bg-white/5 hover:text-neon active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-neon"
                    ><GripVertical size={18} /></button>
                  )}
                  {!locked && <>
                    <button type="button" disabled={index === 0 || lockedIds.includes(items[index - 1]?.id)} onClick={() => moveOne(index, -1)} aria-label={`Переместить элемент ${index + 1} выше`} className="rounded p-1.5 text-zinc-500 hover:text-neon disabled:opacity-25"><ArrowUp size={14} /></button>
                    <button type="button" disabled={index === items.length - 1 || lockedIds.includes(items[index + 1]?.id)} onClick={() => moveOne(index, 1)} aria-label={`Переместить элемент ${index + 1} ниже`} className="rounded p-1.5 text-zinc-500 hover:text-neon disabled:opacity-25"><ArrowDown size={14} /></button>
                  </>}
                </div>
                <div className="min-w-0 flex-1">{renderItem(item, index)}</div>
              </div>
            </div>
          );
        })}
      </div>
      <p role="status" aria-live="polite" className="sr-only">{announcement}</p>
    </>
  );
}