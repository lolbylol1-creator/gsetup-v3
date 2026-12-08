import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, MapPin, Search, X } from "lucide-react";
import { LOCATIONS } from "../data/locations";
import { selectLocation, useSelectedLocation } from "../locationStore";

const OPTIONS = [...LOCATIONS].sort((a, b) => a.city.localeCompare(b.city, "ru") || a.region.localeCompare(b.region, "ru"));
const normalizeSearch = (value: string) => value.toLocaleLowerCase("ru").replace(/ё/g, "е");

export default function LocationPicker({ variant = "field", className = "", disabled = false }: {
  variant?: "header" | "field";
  className?: string;
  disabled?: boolean;
}) {
  const location = useSelectedLocation();
  const [open, setOpen] = useState(false);
  const titleId = useId();
  return (
    <div className={className}>
      {variant === "field" && <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Город объекта</p>}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Выбрать город объекта. Сейчас: ${location.city}, ${location.region}`}
        className={variant === "header"
          ? "flex max-w-[180px] items-center gap-1.5 text-xs text-zinc-300 hover:text-neon focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neon disabled:opacity-50"
          : "input flex items-center gap-2.5 text-left transition hover:border-neon/60 disabled:opacity-60"}
      >
        <MapPin size={variant === "header" ? 14 : 18} className="shrink-0 text-neon" />
        <span className="min-w-0 flex-1">
          <span className="block truncate">{location.city}</span>
          {variant === "field" && <span className="mt-0.5 block truncate text-[10px] text-zinc-500">{location.region}</span>}
        </span>
        <ChevronDown size={14} className="shrink-0" />
      </button>
      {variant === "field" && <p className="mt-1.5 text-[10px] leading-relaxed text-zinc-500">Общий выбор с шапкой сайта. Город можно изменить перед отправкой.</p>}
      {open && <CityDialog titleId={titleId} onClose={() => setOpen(false)} />}
    </div>
  );
}

function CityDialog({ titleId, onClose }: { titleId: string; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const location = useSelectedLocation();
  const [query, setQuery] = useState("");
  const words = normalizeSearch(query).trim().split(/\s+/).filter(Boolean);
  const options = OPTIONS.filter((item) => words.every((word) => normalizeSearch(`${item.city} ${item.region}`).includes(word)));

  useEffect(() => {
    const dialog = dialogRef.current!;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();
    searchRef.current?.focus();
    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="fixed inset-0 m-auto flex h-[min(620px,85dvh)] max-h-[85dvh] w-[calc(100%_-_2rem)] max-w-lg flex-col overflow-hidden rounded-xl border border-line bg-[#0a1012] p-0 text-zinc-200 shadow-2xl backdrop:bg-black/80"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) onClose();
      }}
    >
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <h2 id={titleId} className="font-display text-base font-extrabold uppercase">Город объекта</h2>
          <p className="mt-1 text-[11px] text-zinc-500">Для заявки на монтаж или проектирование</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Закрыть выбор города" className="rounded-lg p-2 text-zinc-400 hover:bg-white/5 hover:text-neon"><X size={22} /></button>
      </div>
      <div className="shrink-0 px-5 py-4">
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Найти город или регион" placeholder="Найти город или регион" className="input !pl-10" />
        </div>
        <p className="mt-2 text-[10px] text-zinc-500" aria-live="polite">Найдено: {options.length}</p>
      </div>
      <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-3 pb-4">
        {options.map((item) => {
          const active = item.city === location.city && item.region === location.region;
          return (
            <button
              key={`${item.city}:${item.region}`}
              type="button"
              aria-pressed={active}
              onClick={() => { selectLocation(item); onClose(); }}
              className={`flex w-full items-center justify-between gap-4 rounded-lg px-3 py-3 text-left transition hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-neon ${active ? "bg-neon/5 text-neon" : "text-zinc-200"}`}
            >
              <span className="min-w-0"><span className="block text-sm">{item.city}</span><span className="mt-1 block text-[10px] text-zinc-500">{item.region}</span></span>
              {active && <Check size={17} className="shrink-0 text-neon" />}
            </button>
          );
        })}
        {!options.length && <p className="py-8 text-center text-sm text-zinc-500">Ничего не найдено. Попробуйте название региона.</p>}
      </div>
    </dialog>,
    document.body,
  );
}