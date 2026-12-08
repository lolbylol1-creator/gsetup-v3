import { useState, type FormEvent } from "react";
import { Eye, EyeOff, ImagePlus, Plus, Save, Trash2 } from "lucide-react";
import { actions, uid, useDB } from "../../store";
import {
  BRAND_LETTERING_STYLES,
  isSafeBrandLink,
  normalizeBrandCarousel,
  type BrandCarouselSettings,
  type GamingBrand,
} from "../../data/brands";
import { prepareBrandImage } from "../../utils/imageUpload";
import BrandCarousel from "../BrandCarousel";
import SortableList from "./SortableList";

export default function BrandsPanel() {
  const db = useDB();
  const [draft, setDraft] = useState(() => normalizeBrandCarousel(db.brandCarousel));
  const [uploading, setUploading] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const patch = (values: Partial<BrandCarouselSettings>) => {
    setDraft((current) => ({ ...current, ...values }));
    setSaved(false);
  };
  const patchBrand = (id: string, values: Partial<GamingBrand>) => {
    setDraft((current) => ({ ...current, items: current.items.map((brand) => brand.id === id ? { ...brand, ...values } : brand) }));
    setSaved(false);
  };
  const save = (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (draft.items.some((brand) => !brand.name.trim())) return setError("Заполните названия всех брендов.");
    if (draft.items.some((brand) => !isSafeBrandLink(brand.url.trim()))) return setError("Ссылки должны начинаться с https://, http:// или / для страницы сайта.");
    if (draft.transitionMs > draft.intervalMs - 200) return setError("Интервал прокрутки должен превышать длительность перехода минимум на 200 мс.");
    try {
      const next = normalizeBrandCarousel({ ...draft, items: draft.items.map((brand) => ({ ...brand, name: brand.name.trim(), url: brand.url.trim() })) });
      actions.saveBrandCarousel(next);
      setDraft(next);
      setSaved(true);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Не удалось сохранить настройки."); }
  };

  const upload = async (id: string, file: File | undefined) => {
    if (!file) return;
    setUploading(id);
    setError("");
    try { patchBrand(id, { image: await prepareBrandImage(file) }); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Не удалось загрузить логотип."); }
    finally { setUploading(null); }
  };

  return (
    <form onSubmit={save} className="max-w-5xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-black uppercase">Карусель брендов</h1>
          <p className="mt-2 text-xs leading-relaxed text-zinc-500">Редактируйте бренды, изображения, ссылки и время прокрутки. Изменения появятся на сайте после сохранения.</p>
        </div>
        <button type="button" onClick={() => { if (confirm("Заменить настройки в редакторе стандартными? Для применения нужно сохранить.")) { setDraft(normalizeBrandCarousel(undefined)); setSaved(false); } }} className="rounded-lg border border-line px-4 py-2 text-xs text-zinc-400 hover:text-neon">Стандартные настройки</button>
      </div>

      <section className="card grid gap-4 p-4 sm:grid-cols-2 md:p-6" aria-label="Настройки карусели">
        <label className="block sm:col-span-2"><span className="mb-1 block text-xs text-zinc-500">Заголовок</span><input required className="input" value={draft.title} onChange={(event) => patch({ title: event.target.value })} /></label>
        <label className="block sm:col-span-2"><span className="mb-1 block text-xs text-zinc-500">Описание</span><input className="input" value={draft.description} onChange={(event) => patch({ description: event.target.value })} /></label>
        <label className="block"><span className="mb-1 block text-xs text-zinc-500">Интервал автопрокрутки, секунды</span><input required type="number" min="1" max="30" step="0.1" className="input" value={draft.intervalMs / 1000} onChange={(event) => patch({ intervalMs: Number(event.target.value) * 1000 })} /></label>
        <label className="block"><span className="mb-1 block text-xs text-zinc-500">Длительность перехода, миллисекунды</span><input required type="number" min="0" max="2000" step="50" className="input" value={draft.transitionMs} onChange={(event) => patch({ transitionMs: Number(event.target.value) })} /></label>
        <label className="block"><span className="mb-1 block text-xs text-zinc-500">Направление автопрокрутки</span><select className="input" value={draft.direction} onChange={(event) => patch({ direction: event.target.value as BrandCarouselSettings["direction"] })}><option value="forward">Вперёд</option><option value="backward">Назад</option></select></label>
        <div className="space-y-3 pt-1">
          <label className="flex cursor-pointer items-center gap-2 text-sm"><input type="checkbox" checked={draft.autoplay} onChange={(event) => patch({ autoplay: event.target.checked })} className="h-4 w-4 accent-[#91EF4D]" /> Автоматическая прокрутка</label>
          <label className="flex cursor-pointer items-center gap-2 text-sm"><input type="checkbox" checked={draft.pauseOnHover} onChange={(event) => patch({ pauseOnHover: event.target.checked })} className="h-4 w-4 accent-[#91EF4D]" /> Пауза при наведении</label>
        </div>
        <p className="text-[11px] leading-relaxed text-zinc-500 sm:col-span-2">Фокус с клавиатуры, свайп и ручная прокрутка приостанавливают автопрокрутку. При настройке браузера «Уменьшение движения» автопрокрутка отключается.</p>
      </section>

      <div className="flex items-center justify-between gap-4">
        <h2 className="font-display text-lg font-extrabold uppercase">Бренды ({draft.items.length})</h2>
        <button type="button" onClick={() => patch({ items: [...draft.items, { id: uid(), name: "Новый бренд", wordmark: "NEW BRAND", subtitle: "", url: "", image: "", lettering: BRAND_LETTERING_STYLES[0].value, hidden: false, order: draft.items.length + 1 }] })} className="btn-outline flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs"><Plus size={14} /> Добавить бренд</button>
      </div>
      <p className="text-xs text-zinc-500">Перетащите за ручку слева или используйте стрелки. Скрытый бренд остаётся в редакторе.</p>

      <SortableList
        items={draft.items}
        label="Порядок брендов"
        onChange={(items) => patch({ items: items.map((brand, index) => ({ ...brand, order: index + 1 })) })}
        renderItem={(brand) => (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className={`text-sm font-bold ${brand.hidden ? "text-zinc-500" : "text-zinc-200"}`}>{brand.name}{brand.hidden ? " / скрыт" : ""}</span>
              <div className="flex gap-1">
                <button type="button" aria-label={brand.hidden ? `Показать ${brand.name}` : `Скрыть ${brand.name}`} onClick={() => patchBrand(brand.id, { hidden: !brand.hidden })} className="rounded-lg p-2 text-zinc-400 hover:text-neon">{brand.hidden ? <EyeOff size={16} /> : <Eye size={16} />}</button>
                <button type="button" aria-label={`Удалить ${brand.name}`} onClick={() => { if (confirm(`Удалить бренд «${brand.name}»?`)) patch({ items: draft.items.filter((item) => item.id !== brand.id) }); }} className="rounded-lg p-2 text-zinc-400 hover:text-red-400"><Trash2 size={16} /></button>
              </div>
            </div>
            <div className="grid gap-4 lg:grid-cols-[180px_1fr]">
              <div className="space-y-2">
                <LogoPreview src={brand.image} name={brand.wordmark || brand.name} />
                <label className={`btn-outline flex cursor-pointer items-center justify-center gap-2 rounded-lg py-2 text-[10px] ${uploading ? "pointer-events-none opacity-50" : ""}`}><ImagePlus size={14} />{uploading === brand.id ? "Обработка..." : "Загрузить логотип"}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={!!uploading} hidden onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; void upload(brand.id, file); }} /></label>
                {brand.image && <button type="button" onClick={() => patchBrand(brand.id, { image: "" })} className="w-full text-[10px] text-zinc-500 hover:text-red-400">Убрать картинку, оставить текст</button>}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block"><span className="mb-1 block text-[11px] text-zinc-500">Название</span><input required className="input" value={brand.name} onChange={(event) => patchBrand(brand.id, { name: event.target.value })} /></label>
                <label className="block"><span className="mb-1 block text-[11px] text-zinc-500">Текст вместо логотипа</span><input className="input" value={brand.wordmark} onChange={(event) => patchBrand(brand.id, { wordmark: event.target.value })} /></label>
                <label className="block"><span className="mb-1 block text-[11px] text-zinc-500">Подпись</span><input className="input" value={brand.subtitle || ""} onChange={(event) => patchBrand(brand.id, { subtitle: event.target.value })} /></label>
                <label className="block"><span className="mb-1 block text-[11px] text-zinc-500">Ссылка</span><input className="input" placeholder="https://brand.com или /catalog" value={brand.url} onChange={(event) => patchBrand(brand.id, { url: event.target.value })} /></label>
                <label className="block"><span className="mb-1 block text-[11px] text-zinc-500">Изображение по адресу</span><input className="input" placeholder={brand.image?.startsWith("data:") ? "Изображение загружено с компьютера" : "/images/logo.png или https://..."} value={brand.image?.startsWith("data:") ? "" : brand.image || ""} onChange={(event) => patchBrand(brand.id, { image: event.target.value })} /></label>
                <label className="block"><span className="mb-1 block text-[11px] text-zinc-500">Оформление текста</span><select className="input" value={brand.lettering} onChange={(event) => patchBrand(brand.id, { lettering: event.target.value })}>{!BRAND_LETTERING_STYLES.some((style) => style.value === brand.lettering) && <option value={brand.lettering}>Фирменное оформление</option>}{BRAND_LETTERING_STYLES.map((style) => <option key={style.value} value={style.value}>{style.name}</option>)}</select></label>
              </div>
            </div>
          </div>
        )}
      />

      <section aria-label="Предпросмотр карусели">
        <h2 className="font-display mb-4 text-lg font-extrabold uppercase">Предпросмотр</h2>
        {draft.items.some((brand) => !brand.hidden) ? <BrandCarousel settings={normalizeBrandCarousel(draft)} sectionId="admin-brand-preview" /> : <p className="py-6 text-sm text-zinc-500">Все бренды скрыты или удалены. Карусель не будет отображаться.</p>}
      </section>
      <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-[#0a1214]/95 p-4 backdrop-blur">
        <p role="status" className={`text-xs ${error ? "text-red-400" : saved ? "text-neon" : "text-zinc-500"}`}>{error || (saved ? "Настройки карусели сохранены." : "Сохраните, чтобы применить настройки к сайту.")}</p>
        <button type="submit" disabled={!!uploading} className="btn-neon flex items-center gap-2 rounded-lg px-5 py-3 text-xs disabled:opacity-50"><Save size={15} /> Сохранить изменения</button>
      </div>
    </form>
  );
}

function LogoPreview({ src, name }: { src?: string; name: string }) {
  const [brokenSrc, setBrokenSrc] = useState<string | null>(null);
  return <div className="grid h-20 place-items-center overflow-hidden rounded-lg bg-[#111a1d] p-3">{src && brokenSrc !== src ? <img src={src} alt={name} onError={() => setBrokenSrc(src)} className="max-h-14 max-w-full object-contain" /> : <span className="text-center text-sm font-bold text-zinc-400">{name}</span>}</div>;
}