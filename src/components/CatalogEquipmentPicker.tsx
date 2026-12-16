import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Search, X } from "lucide-react";
import { fmtPrice, useDB } from "../store";
import { ProductImage } from "./ProductCard";

export default function CatalogEquipmentPicker({ selectedIds, onToggle, onClose }: {
  selectedIds: string[];
  onToggle: (id: string) => void;
  onClose: () => void;
}) {
  const db = useDB();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [brand, setBrand] = useState("");
  const [onlySelected, setOnlySelected] = useState(false);
  const [limit, setLimit] = useState(18);
  const available = useMemo(() => db.products.filter((product) => !product.hidden), [db.products]);
  const brands = useMemo(() => [...new Set(available.map((product) => product.brand).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ru")), [available]);
  const selected = new Set(selectedIds);
  const results = available.filter((product) => {
    if (category && product.categoryId !== category) return false;
    if (brand && product.brand !== brand) return false;
    if (onlySelected && !selected.has(product.id)) return false;
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const text = `${product.name} ${product.brand} ${product.sku} ${product.type} ${product.short} ${product.tags.join(" ")} ${product.compat.join(" ")}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });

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

  useEffect(() => setLimit(18), [query, category, brand, onlySelected]);

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-labelledby="catalog-picker-title"
      className="fixed inset-0 m-auto h-[96dvh] max-h-[96dvh] w-[98vw] max-w-[1700px] overflow-hidden rounded-xl border border-line bg-[#0d1317] p-0 text-zinc-200 backdrop:bg-black/85"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) onClose();
      }}
    >
      <div className="flex h-full flex-col">
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-4 py-4 sm:px-6">
          <div>
            <h3 id="catalog-picker-title" className="font-display text-lg font-extrabold uppercase">Оборудование из каталога</h3>
            <p className="mt-1 text-xs text-zinc-500">Выберите товары. Количество и метраж можно изменить в калькуляторе.</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-2 hover:bg-white/5 hover:text-neon" aria-label="Закрыть каталог"><X size={23} /></button>
        </div>

        <div className="shrink-0 space-y-3 border-b border-line p-4 sm:px-6">
          <div className="relative">
            <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} className="input !pl-10" placeholder="Название, бренд или артикул" aria-label="Поиск оборудования" />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <select value={category} onChange={(event) => setCategory(event.target.value)} className="input min-w-0 sm:!w-auto" aria-label="Категория оборудования">
              <option value="">Все категории</option>
              {db.categories.filter((item) => available.some((product) => product.categoryId === item.id)).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
            <select value={brand} onChange={(event) => setBrand(event.target.value)} className="input min-w-0 sm:!w-auto" aria-label="Бренд оборудования">
              <option value="">Все бренды</option>
              {brands.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-400"><input type="checkbox" className="h-4 w-4 accent-[#91EF4D]" checked={onlySelected} onChange={(event) => setOnlySelected(event.target.checked)} /> Только выбранные</label>
            <span aria-live="polite" className="text-xs text-zinc-500 sm:ml-auto">Найдено: {results.length}</span>
          </div>
        </div>

        <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {results.slice(0, limit).map((product) => (
              <label key={product.id} className={`flex cursor-pointer gap-3 rounded-lg border p-4 transition-colors ${selected.has(product.id) ? "border-neon/60 bg-neon/5" : "border-line hover:border-white/25"}`}>
                <input type="checkbox" checked={selected.has(product.id)} onChange={() => onToggle(product.id)} className="mt-1 h-5 w-5 shrink-0 accent-[#91EF4D]" aria-label={`Добавить в расчёт: ${product.name}`} />
                <div className="min-w-0 flex-1">
                  <div className="mb-3 flex gap-3">
                    <div className="h-20 w-24 shrink-0 overflow-hidden rounded bg-white/5"><ProductImage p={product} className="h-full w-full" /></div>
                    <div className="min-w-0">
                      <span className="text-[11px] font-semibold uppercase text-neon">{product.brand}</span>
                      <p className="text-sm font-semibold leading-snug">{product.name}</p>
                    </div>
                  </div>
                  {product.sku && <p className="text-[11px] text-zinc-500">Арт. {product.sku}</p>}
                  <p className="mt-1 text-base font-bold">{fmtPrice(product.price)} <span className="text-[11px] font-normal text-zinc-500">за товар / упаковку</span></p>
                  <p className="mt-1 text-[11px] text-zinc-500">{product.length ? `${product.length} / ` : ""}{product.inStock ? "В наличии" : "Под заказ"}</p>
                </div>
              </label>
            ))}
          </div>
          {!results.length && <p className="py-14 text-center text-sm text-zinc-400">Ничего не найдено. Измените поиск или фильтры.</p>}
          {results.length > limit && <button type="button" onClick={() => setLimit((value) => value + 18)} className="btn-outline mt-4 w-full rounded-lg py-3 text-xs">Показать ещё {Math.min(18, results.length - limit)}</button>}
        </div>

        <div className="flex shrink-0 items-center justify-between gap-4 border-t border-line px-4 py-4 sm:px-6">
          <span className="text-xs text-zinc-400">В расчёте: <b className="text-neon">{selectedIds.length}</b> поз.</span>
          <button type="button" onClick={onClose} className="btn-neon rounded-lg px-7 py-3 text-xs">Готово, к расчёту</button>
        </div>
      </div>
    </dialog>,
    document.body,
  );
}