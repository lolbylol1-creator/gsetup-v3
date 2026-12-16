import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Filter, Search, X } from "lucide-react";
import { useDB } from "../store";
import ProductCard from "../components/ProductCard";

function CheckGroup({
  title,
  options,
  value,
  onChange,
}: {
  title: string;
  options: string[];
  value: string[];
  onChange: (v: string[]) => void;
}) {
  if (!options.length) return null;
  return (
    <div className="border-t border-line pt-4">
      <div className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-zinc-400">{title}</div>
      <div className="space-y-2">
        {options.map((o) => (
          <label key={o} className="flex cursor-pointer items-center gap-2.5 text-sm text-zinc-200">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[#91EF4D]"
              checked={value.includes(o)}
              onChange={() => onChange(value.includes(o) ? value.filter((x) => x !== o) : [...value, o])}
            />
            {o}
          </label>
        ))}
      </div>
    </div>
  );
}

const lenNum = (s: string) => parseFloat(s) || 0;

export default function Catalog() {
  const db = useDB();
  const [params, setParams] = useSearchParams();
  const cat = params.get("cat") || "";
  const [q, setQ] = useState("");
  const [brands, setBrands] = useState<string[]>([]);
  const [types, setTypes] = useState<string[]>([]);
  const [lengths, setLengths] = useState<string[]>([]);
  const [matter, setMatter] = useState(false);
  const [chroma, setChroma] = useState(false);
  const [alice, setAlice] = useState(false);
  const [onlyStock, setOnlyStock] = useState(false);
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [sort, setSort] = useState("default");
  const [mobile, setMobile] = useState(false);
  const [shown, setShown] = useState(18);

  useEffect(() => {
    setShown(18);
  }, [cat, q, brands, types, lengths, matter, chroma, alice, onlyStock, min, max, sort]);

  const visible = useMemo(() => db.products.filter((p) => !p.hidden), [db.products]);
  const inCat = useMemo(() => visible.filter((p) => !cat || p.categoryId === cat), [visible, cat]);

  const uniq = (f: (p: (typeof inCat)[number]) => string) =>
    [...new Set(inCat.map(f).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ru", { numeric: true }));
  const brandOpts = uniq((p) => p.brand);
  const typeOpts = uniq((p) => p.type);
  const lengthOpts = uniq((p) => p.length).sort((a, b) => lenNum(a) - lenNum(b));

  const list = useMemo(() => {
    const words = q.trim().toLocaleLowerCase("ru").split(/\s+/).filter(Boolean);
    let r = inCat.filter((p) => {
      const searchable = `${p.name} ${p.sku} ${p.brand} ${p.type} ${p.short} ${p.length} ${p.tags.join(" ")} ${p.compat.join(" ")} ${p.specs.map((spec) => spec.v).join(" ")}`.toLocaleLowerCase("ru");
      if (words.some((word) => !searchable.includes(word))) return false;
      if (brands.length && !brands.includes(p.brand)) return false;
      if (types.length && !types.includes(p.type)) return false;
      if (lengths.length && !lengths.includes(p.length)) return false;
      if (matter && !p.matter) return false;
      if (chroma && !p.chroma) return false;
      if (alice && !p.compat.some((value) => /алис|yandex/i.test(value))) return false;
      if (onlyStock && !p.inStock) return false;
      if ((min || max) && !p.price) return false;
      if (min && p.price < +min) return false;
      if (max && p.price > +max) return false;
      return true;
    });
    if (sort === "asc" || sort === "desc") r = [...r].sort((a, b) => {
      if (!a.price && !b.price) return 0;
      if (!a.price) return 1;
      if (!b.price) return -1;
      return sort === "asc" ? a.price - b.price : b.price - a.price;
    });
    if (sort === "name") r = [...r].sort((a, b) => a.name.localeCompare(b.name, "ru"));
    return r;
  }, [inCat, q, brands, types, lengths, matter, chroma, alice, onlyStock, min, max, sort]);

  const reset = () => {
    setQ("");
    setBrands([]);
    setTypes([]);
    setLengths([]);
    setMatter(false);
    setChroma(false);
    setAlice(false);
    setOnlyStock(false);
    setMin("");
    setMax("");
  };
  const setCat = (id: string) => {
    reset();
    setParams(id ? { cat: id } : {});
  };
  const curCat = db.categories.find((c) => c.id === cat);

  const Filters = (
    <div className="space-y-4">
      <CheckGroup title="Бренд" options={brandOpts} value={brands} onChange={setBrands} />
      <CheckGroup title="Тип" options={typeOpts} value={types} onChange={setTypes} />
      <CheckGroup title="Длина" options={lengthOpts} value={lengths} onChange={setLengths} />
      <div className="space-y-2 border-t border-line pt-4">
        <label className="flex cursor-pointer items-center gap-2.5 text-sm">
          <input type="checkbox" className="h-4 w-4 accent-[#91EF4D]" checked={matter} onChange={(e) => setMatter(e.target.checked)} />
          Поддержка Matter
        </label>
        <label className="flex cursor-pointer items-center gap-2.5 text-sm">
          <input type="checkbox" className="h-4 w-4 accent-[#91EF4D]" checked={chroma} onChange={(e) => setChroma(e.target.checked)} />
          Razer Chroma
        </label>
        <label className="flex cursor-pointer items-center gap-2.5 text-sm" title="Для части устройств нужен совместимый Matter-хаб или мост.">
          <input type="checkbox" className="h-4 w-4 accent-[#91EF4D]" checked={alice} onChange={(e) => setAlice(e.target.checked)} />
          Работает с Алисой
        </label>
        {alice && <p className="text-[11px] leading-relaxed text-zinc-500">Для некоторых моделей нужен хаб. Условия подключения указаны в описании товара.</p>}
        <label className="flex cursor-pointer items-center gap-2.5 text-sm">
          <input type="checkbox" className="h-4 w-4 accent-[#91EF4D]" checked={onlyStock} onChange={(e) => setOnlyStock(e.target.checked)} />
          Только в наличии
        </label>
      </div>
      <div className="border-t border-line pt-4">
        <div className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-zinc-400">Цена, ₽</div>
        <div className="flex items-center gap-2">
          <input className="input" type="number" min="0" aria-label="Минимальная цена" placeholder="от" value={min} onChange={(e) => setMin(e.target.value)} />
          <span className="text-zinc-500">—</span>
          <input className="input" type="number" min="0" aria-label="Максимальная цена" placeholder="до" value={max} onChange={(e) => setMax(e.target.value)} />
        </div>
      </div>
      <button onClick={reset} className="w-full rounded-lg border border-white/10 py-2.5 text-xs text-zinc-300 hover:border-neon hover:text-neon">
        Сбросить фильтры
      </button>
    </div>
  );

  return (
    <main className="mx-auto max-w-[1280px] px-4 py-8 md:px-6">
      <div className="text-xs text-zinc-500">
        <Link to="/" className="hover:text-neon">Главная</Link> / <span className="text-zinc-300">Каталог</span>
        {curCat && <> / <span className="text-zinc-300">{curCat.name}</span></>}
      </div>
      <h1 className="font-display mt-3 text-3xl font-black uppercase md:text-4xl">
        {curCat ? curCat.name : "Каталог"} <span className="text-neon">оборудования</span>
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-zinc-400">
        Выберите товары и нажмите «В подборку» — мы подберём систему под вашу комнату и рассчитаем стоимость.
      </p>

      <div className="scrollbar-thin mt-6 flex gap-2 overflow-x-auto pb-2">
        <button
          onClick={() => setCat("")}
          className={`shrink-0 rounded-full border px-4 py-2 text-xs ${!cat ? "border-neon bg-neon/15 text-neon" : "border-white/10 text-zinc-300 hover:border-neon/50"}`}
        >
          Все товары · {visible.length}
        </button>
        {db.categories.map((c) => {
          const n = visible.filter((p) => p.categoryId === c.id).length;
          return (
            <button
              key={c.id}
              onClick={() => setCat(c.id)}
              className={`shrink-0 rounded-full border px-4 py-2 text-xs ${cat === c.id ? "border-neon bg-neon/15 text-neon" : "border-white/10 text-zinc-300 hover:border-neon/50"}`}
            >
              {c.emoji} {c.name} · {n}
            </button>
          );
        })}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[250px_1fr]">
        <aside className="card hidden h-fit p-5 lg:block">{Filters}</aside>

        <div>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <div className="relative min-w-[200px] flex-1">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input className="input !pl-10" placeholder="Поиск по названию, артикулу, бренду" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <select className="input !w-auto" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="default">По умолчанию</option>
              <option value="asc">Цена ↑</option>
              <option value="desc">Цена ↓</option>
              <option value="name">По названию</option>
            </select>
            <button onClick={() => setMobile(true)} className="btn-outline flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs lg:hidden">
              <Filter size={14} /> Фильтры
            </button>
          </div>
          <div className="mb-3 text-xs text-zinc-500">Найдено: {list.length} / показано: {Math.min(shown, list.length)}</div>
          {list.length ? (
            <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {list.slice(0, shown).map((p) => (
                <ProductCard key={p.id} p={p} />
              ))}
            </div>
            {shown < list.length && <button type="button" onClick={() => setShown((value) => value + 18)} className="btn-outline mt-6 w-full rounded-lg py-3 text-xs">Показать ещё {Math.min(18, list.length - shown)}</button>}
            </>
          ) : (
            <div className="card p-12 text-center text-zinc-400">
              Ничего не найдено. Измените фильтры или{" "}
              <button className="text-neon underline" onClick={() => window.dispatchEvent(new Event("gsetup:request"))}>
                запросите подбор
              </button>
              .
            </div>
          )}
        </div>
      </div>

      {mobile && (
        <div className="fixed inset-0 z-50 bg-black/80" onClick={() => setMobile(false)}>
          <div className="absolute inset-y-0 right-0 w-[86%] max-w-sm overflow-y-auto bg-[#0d1317] p-5" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <div className="font-display text-lg font-bold">Фильтры</div>
              <button onClick={() => setMobile(false)}><X /></button>
            </div>
            {Filters}
            <button onClick={() => setMobile(false)} className="btn-neon mt-5 w-full rounded-lg py-3 text-xs">
              Показать ({list.length})
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
