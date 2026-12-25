import { useState, type FormEvent } from "react";
import { Plus, Save, Trash2, MoveUp, MoveDown } from "lucide-react";
import { actions, uid, useDB } from "../../store";
import { normalizeFooter, type FooterIcon, type FooterSettings, type FooterSocial } from "../../data/siteContent";
import { isSafeContactUrl } from "../../utils/url";

const ICON_OPTIONS: { value: FooterIcon; label: string }[] = [
  { value: "youtube", label: "YouTube" },
  { value: "vk", label: "VK" },
  { value: "instagram", label: "Instagram" },
  { value: "telegram", label: "Telegram" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "phone", label: "Телефон" },
];

export default function FooterPanel() {
  const db = useDB();
  const [draft, setDraft] = useState<FooterSettings>(() => normalizeFooter(db.footer));
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const update = <K extends keyof FooterSettings>(key: K, value: FooterSettings[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  };

  const updateSocial = (id: string, patch: Partial<FooterSocial>) => {
    setDraft((prev) => ({ ...prev, social: prev.social.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));
    setSaved(false);
  };

  const addSocial = () => {
    const newSocial: FooterSocial = { id: uid(), icon: "telegram", label: "", url: "" };
    setDraft((prev) => ({ ...prev, social: [...prev.social, newSocial] }));
    setSaved(false);
  };

  const removeSocial = (id: string) => {
    setDraft((prev) => ({ ...prev, social: prev.social.filter((s) => s.id !== id) }));
    setSaved(false);
  };

  const moveSocial = (index: number, direction: -1 | 1) => {
    const next = [...draft.social];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setDraft((prev) => ({ ...prev, social: next }));
    setSaved(false);
  };

  const updateScriptLine = (index: number, value: string) => {
    const next = [...draft.scriptLines];
    next[index] = value;
    setDraft((prev) => ({ ...prev, scriptLines: next }));
    setSaved(false);
  };

  const addScriptLine = () => {
    setDraft((prev) => ({ ...prev, scriptLines: [...prev.scriptLines, ""] }));
    setSaved(false);
  };

  const removeScriptLine = (index: number) => {
    setDraft((prev) => ({ ...prev, scriptLines: prev.scriptLines.filter((_, i) => i !== index) }));
    setSaved(false);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError("");
    // Допускаем пустую строку, http(s)://, tel: и mailto: — остальные схемы отклоняем.
    for (const s of draft.social) {
      if (s.url && !isSafeContactUrl(s.url)) {
        setError(`Некорректная ссылка: ${s.url}. Используйте https://, http://, tel: или mailto:.`);
        return;
      }
    }
    actions.saveFooter(draft);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleReset = () => {
    if (confirm("Сбросить настройки футера к стандартным?")) {
      actions.resetFooter();
      setDraft(normalizeFooter(undefined));
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-4xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
        <div>
          <h1 className="font-display text-2xl font-black uppercase">Управление футером</h1>
          <p className="mt-1 text-xs text-zinc-400">Настройте содержимое нижней части сайта</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button type="button" onClick={handleReset} className="rounded-lg border border-line px-4 py-2 text-xs text-zinc-400 hover:border-white/30 hover:text-white">
            Сбросить
          </button>
          <button type="submit" className="btn-neon flex items-center gap-2 rounded-lg px-5 py-2 text-xs">
            <Save size={14} /> {saved ? "Сохранено!" : "Сохранить"}
          </button>
        </div>
      </div>

      {error && <div className="rounded-lg bg-red-500/10 px-4 py-3 text-xs text-red-400">{error}</div>}

      {/* Logo */}
      <div className="card flex items-center justify-between p-4">
        <div>
          <h3 className="text-sm font-bold">Логотип</h3>
          <p className="mt-1 text-xs text-zinc-500">Показывать логотип во футере</p>
        </div>
        <label className="relative inline-flex cursor-pointer items-center">
          <input type="checkbox" className="peer sr-only" checked={draft.logo} onChange={(e) => update("logo", e.target.checked)} />
          <div className="h-6 w-11 rounded-full bg-zinc-700 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-neon peer-checked:after:translate-x-full peer-checked:after:border-white"></div>
        </label>
      </div>

      {/* Navigation links */}
      <div className="card flex items-center justify-between p-4">
        <div>
          <h3 className="text-sm font-bold">Навигационные ссылки</h3>
          <p className="mt-1 text-xs text-zinc-500">Показывать меню сайта во футере</p>
        </div>
        <label className="relative inline-flex cursor-pointer items-center">
          <input type="checkbox" className="peer sr-only" checked={draft.navLinks} onChange={(e) => update("navLinks", e.target.checked)} />
          <div className="h-6 w-11 rounded-full bg-zinc-700 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-neon peer-checked:after:translate-x-full peer-checked:after:border-white"></div>
        </label>
      </div>

      {/* Admin link */}
      <div className="card space-y-3 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold">Ссылка для сотрудников</h3>
            <p className="mt-1 text-xs text-zinc-500">Показывать ссылку на админку</p>
          </div>
          <label className="relative inline-flex cursor-pointer items-center">
            <input type="checkbox" className="peer sr-only" checked={draft.showAdminLink} onChange={(e) => update("showAdminLink", e.target.checked)} />
            <div className="h-6 w-11 rounded-full bg-zinc-700 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-neon peer-checked:after:translate-x-full peer-checked:after:border-white"></div>
          </label>
        </div>
        {draft.showAdminLink && (
          <div>
            <label className="mb-1 block text-xs text-zinc-400">Текст ссылки</label>
            <input type="text" className="input" value={draft.adminLinkLabel} onChange={(e) => update("adminLinkLabel", e.target.value)} placeholder="Вход для сотрудников" />
          </div>
        )}
      </div>

      {/* Location */}
      <div className="card space-y-3 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold">Локация</h3>
            <p className="mt-1 text-xs text-zinc-500">Показывать город и информацию о выезде</p>
          </div>
          <label className="relative inline-flex cursor-pointer items-center">
            <input type="checkbox" className="peer sr-only" checked={draft.showLocation} onChange={(e) => update("showLocation", e.target.checked)} />
            <div className="h-6 w-11 rounded-full bg-zinc-700 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-neon peer-checked:after:translate-x-full peer-checked:after:border-white"></div>
          </label>
        </div>
        {draft.showLocation && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Город / регион</label>
              <input type="text" className="input" value={draft.location} onChange={(e) => update("location", e.target.value)} placeholder="Санкт-Петербург и ЛО" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Подпись</label>
              <input type="text" className="input" value={draft.locationSub} onChange={(e) => update("locationSub", e.target.value)} placeholder="Выезд на замер — бесплатно" />
            </div>
          </div>
        )}
      </div>

      {/* Social links */}
      <div className="card space-y-3 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold">Социальные сети</h3>
            <p className="mt-1 text-xs text-zinc-500">Ссылки на соцсети и мессенджеры</p>
          </div>
          <label className="relative inline-flex cursor-pointer items-center">
            <input type="checkbox" className="peer sr-only" checked={draft.showSocial} onChange={(e) => update("showSocial", e.target.checked)} />
            <div className="h-6 w-11 rounded-full bg-zinc-700 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-neon peer-checked:after:translate-x-full peer-checked:after:border-white"></div>
          </label>
        </div>
        {draft.showSocial && (
          <>
            <div className="space-y-2">
              {draft.social.map((social, index) => (
                <div key={social.id} className="flex items-center gap-2 rounded-lg border border-line bg-black/20 p-2">
                  <div className="flex flex-col gap-0.5">
                    <button type="button" onClick={() => moveSocial(index, -1)} disabled={index === 0} className="text-zinc-500 hover:text-white disabled:opacity-30" title="Переместить вверх">
                      <MoveUp size={12} />
                    </button>
                    <button type="button" onClick={() => moveSocial(index, 1)} disabled={index === draft.social.length - 1} className="text-zinc-500 hover:text-white disabled:opacity-30" title="Переместить вниз">
                      <MoveDown size={12} />
                    </button>
                  </div>
                  <select className="input !w-32" value={social.icon} onChange={(e) => updateSocial(social.id, { icon: e.target.value as FooterIcon })}>
                    {ICON_OPTIONS.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                  </select>
                  <input type="text" className="input !w-32" placeholder="Подпись" value={social.label} onChange={(e) => updateSocial(social.id, { label: e.target.value })} />
                  <input type="text" className="input flex-1" placeholder="https://..." value={social.url} onChange={(e) => updateSocial(social.id, { url: e.target.value })} />
                  <button type="button" onClick={() => removeSocial(social.id)} className="rounded-lg p-2 text-zinc-500 hover:bg-red-500/10 hover:text-red-400" title="Удалить">
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
            <button type="button" onClick={addSocial} className="flex items-center gap-2 rounded-lg border border-dashed border-line px-4 py-2 text-xs text-zinc-400 hover:border-neon hover:text-neon">
              <Plus size={14} /> Добавить ссылку
            </button>
          </>
        )}
      </div>

      {/* Script text */}
      <div className="card space-y-3 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold">Рукописный текст</h3>
            <p className="mt-1 text-xs text-zinc-500">Надпись в правой части футера</p>
          </div>
          <label className="relative inline-flex cursor-pointer items-center">
            <input type="checkbox" className="peer sr-only" checked={draft.showScript} onChange={(e) => update("showScript", e.target.checked)} />
            <div className="h-6 w-11 rounded-full bg-zinc-700 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-neon peer-checked:after:translate-x-full peer-checked:after:border-white"></div>
          </label>
        </div>
        {draft.showScript && (
          <>
            <div className="space-y-2">
              {draft.scriptLines.map((line, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input type="text" className="input flex-1" placeholder="Строка" value={line} onChange={(e) => updateScriptLine(index, e.target.value)} />
                  <button type="button" onClick={() => removeScriptLine(index)} className="rounded-lg p-2 text-zinc-500 hover:bg-red-500/10 hover:text-red-400" title="Удалить строку">
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
            <button type="button" onClick={addScriptLine} className="flex items-center gap-2 rounded-lg border border-dashed border-line px-4 py-2 text-xs text-zinc-400 hover:border-neon hover:text-neon">
              <Plus size={14} /> Добавить строку
            </button>
          </>
        )}
      </div>

      {/* Copyright */}
      <div className="card space-y-2 p-4">
        <h3 className="text-sm font-bold">Копирайт</h3>
        <input type="text" className="input" value={draft.copyright} onChange={(e) => update("copyright", e.target.value)} placeholder="© 2024 Gaming Setup" />
      </div>
    </form>
  );
}
