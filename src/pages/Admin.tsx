import { assetUrl } from "../utils/assets";
import { useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
  Cpu,
  Eye,
  EyeOff,
  FolderTree,
  GripVertical,
  Home,
  Image as ImageIcon,
  ImagePlus,
  Inbox,
  KeyRound,
  Layers,
  LayoutDashboard,
  LogOut,
  Navigation,
  Package,
  Pencil,
  Plus,
  Ruler,
  Save,
  Trash2,
  Users,
  Wrench,
  X,
} from "lucide-react";
import { Logo } from "../components/Layout";
import { actions, compressImage, fmtPrice, uid, useDB, type Category, type Employee, type Product, type Project } from "../store";
import {
  NAV_PAGES,
  NAV_SECTIONS,
  SEED_DESIGN,
  type DesignPage,
  type DesignSection,
  type NavItem,
  type Solution,
  type Stat,
} from "../data/siteContent";
import { formatMoney } from "../utils/estimate";
import { generatePassword, generateRecoveryCode, hashSecret } from "../utils/security";
import { isSafeHttpUrl } from "../utils/url";
import { formatLocation } from "../locationStore";
import BrandsPanel from "../components/admin/BrandsPanel";
import HomeBlocksPanel from "../components/admin/HomeBlocksPanel";
import SystemBlockPanel from "../components/admin/SystemBlockPanel";
import FooterPanel from "../components/admin/FooterPanel";

const SESSION = "gsetup-admin";

export default function Admin() {
  const [auth, setAuth] = useState(!!sessionStorage.getItem(SESSION));
  if (!auth)
    return (
      <Login
        onOk={() => {
          sessionStorage.setItem(SESSION, "1");
          setAuth(true);
        }}
      />
    );
  return (
    <Panel
      onLogout={() => {
        sessionStorage.removeItem(SESSION);
        setAuth(false);
      }}
    />
  );
}

function Login({ onOk }: { onOk: () => void }) {
  const [l, setL] = useState("");
  const [p, setP] = useState("");
  const [err, setErr] = useState(false);
  return (
    <div className="grid min-h-screen place-items-center bg-[radial-gradient(circle_at_50%_0%,rgba(145,239,77,0.12),transparent_60%)] px-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const employee = actions.findEmployeeByLogin(l);
          const ok = !!employee && employee.active && !!employee.passwordHash && employee.passwordHash === hashSecret(p);
          if (ok) onOk();
          else setErr(true);
        }}
        className="card w-full max-w-sm space-y-4 p-7"
      >
        <div className="flex justify-center">
          <Logo />
        </div>
        <h1 className="font-display text-center text-lg font-extrabold uppercase">Вход в админку</h1>
        <input className="input" placeholder="Логин" value={l} onChange={(e) => setL(e.target.value)} autoFocus />
        <input className="input" type="password" placeholder="Пароль" value={p} onChange={(e) => setP(e.target.value)} />
        {err && <div className="text-xs text-red-400">Неверный логин или пароль или доступ закрыт</div>}
        <button className="btn-neon w-full rounded-lg py-3 text-xs">Войти</button>
        <button
          type="button"
          onClick={() => {
            const login = window.prompt("Восстановление доступа. Укажите логин сотрудника:", "");
            if (login === null) return;
            const employee = actions.findEmployeeByLogin(login);
            if (!employee || !employee.active) {
              setErr(true);
              return;
            }
            const code = window.prompt(`Сотрудник: ${employee.name}\nВведите контрольный код:`, "");
            if (code === null) return;
            if (!employee.recoveryCodeHash || hashSecret(code.trim()) !== employee.recoveryCodeHash) {
              setErr(true);
              return;
            }
            const fresh = generatePassword(14);
            actions.resetEmployeePassword(employee.id, fresh);
            window.alert(`Новый пароль для «${employee.name}»: ${fresh}\nСохраните его и смените после входа.`);
          }}
          className="block w-full text-center text-xs text-zinc-500 hover:text-neon"
        >
          Восстановить доступ по контрольному коду
        </button>
        <Link to="/" className="block text-center text-xs text-zinc-500 hover:text-neon">← На сайт</Link>
      </form>
    </div>
  );
}

type Tab = "dash" | "products" | "cats" | "projects" | "solutions" | "system" | "mount" | "design" | "nav" | "home" | "brands" | "blocks" | "footer" | "staff" | "leads";

function Panel({ onLogout }: { onLogout: () => void }) {
  const [tab, setTab] = useState<Tab>("dash");
  const [draggedTab, setDraggedTab] = useState<Tab | null>(null);
  const [dropTarget, setDropTarget] = useState<{ tab: Tab; position: "before" | "after" } | null>(null);
  const db = useDB();
  const newLeads = db.leads.filter((l) => l.status === "new").length;
  const items: [Tab, string, typeof Package][] = [
    ["dash", "Dashboard", LayoutDashboard],
    ["products", "Товары", Package],
    ["cats", "Категории", FolderTree],
    ["projects", "Проекты", ImageIcon],
    ["solutions", "Решения", Layers],
    ["system", "Единая система", Cpu],
    ["mount", "Монтаж", Wrench],
    ["design", "Проектирование", Ruler],
    ["nav", "Меню", Navigation],
    ["home", "Главная", Home],
    ["brands", "Карусель брендов", ImageIcon],
    ["blocks", "Блоки сайта", Layers],
    ["footer", "Футер", LayoutDashboard],
    ["staff", "Сотрудники", Users],
    ["leads", "Заявки", Inbox],
  ];
  const defaultMenuOrder = items.map(([key]) => key);
  const storedMenuOrder = (db.adminMenuOrder ?? []).filter((key): key is Tab => defaultMenuOrder.includes(key as Tab));
  const menuOrder = [...storedMenuOrder, ...defaultMenuOrder.filter((key) => !storedMenuOrder.includes(key))];
  const menuPosition = new Map(menuOrder.map((key, index) => [key, index]));
  const sortedItems = [...items].sort((a, b) => (menuPosition.get(a[0]) ?? 0) - (menuPosition.get(b[0]) ?? 0));

  return (
    <div className="min-h-screen lg:flex">
      <aside className="border-b border-line bg-[#0c1216] p-4 lg:min-h-screen lg:w-60 lg:border-b-0 lg:border-r">
        <Logo small />
        <div className="font-display mt-3 text-[11px] font-bold uppercase tracking-widest text-neon">Admin</div>
        <p className="mt-3 hidden text-[10px] leading-relaxed text-zinc-600 lg:block">Перетащите раздел, чтобы изменить порядок меню</p>
        <nav aria-label="Разделы админки" className="mt-4 flex gap-2 overflow-x-auto lg:flex-col lg:overflow-x-visible">
          {sortedItems.map(([k, label, Icon]) => {
            const indicator = dropTarget?.tab === k && dropTarget.position;
            return (
              <div
                key={k}
                draggable
                onDragStart={(event) => {
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", k);
                  setDraggedTab(k);
                }}
                onDragEnd={() => {
                  setDraggedTab(null);
                  setDropTarget(null);
                }}
                onDragOver={(event) => {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                  const rect = event.currentTarget.getBoundingClientRect();
                  setDropTarget({ tab: k, position: event.clientY < rect.top + rect.height / 2 ? "before" : "after" });
                }}
                onDragLeave={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node)) setDropTarget((current) => current?.tab === k ? null : current);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  const dragged = event.dataTransfer.getData("text/plain") as Tab || draggedTab;
                  if (dragged) setDraggedTab(dragged);
                  const rect = event.currentTarget.getBoundingClientRect();
                  const position = event.clientY < rect.top + rect.height / 2 ? "before" : "after";
                  if (dragged && dragged !== k) {
                    const next = [...menuOrder];
                    const from = next.indexOf(dragged);
                    if (from >= 0) {
                      const [moving] = next.splice(from, 1);
                      const to = next.indexOf(k);
                      next.splice(to + (position === "after" ? 1 : 0), 0, moving);
                      actions.saveAdminMenuOrder(next);
                    }
                  }
                  setDraggedTab(null);
                  setDropTarget(null);
                }}
                className={`relative shrink-0 lg:w-full ${draggedTab === k ? "opacity-35" : ""}`}
              >
                {indicator === "before" && <span className="pointer-events-none absolute -top-1 left-1 right-1 z-10 h-0.5 rounded-full bg-neon shadow-[0_0_8px_#91EF4D]" />}
                <button
                  type="button"
                  onClick={() => setTab(k)}
                  className={`flex w-full items-center gap-2 rounded-lg px-2 py-2.5 text-sm transition ${
                    tab === k ? "bg-neon/15 text-neon" : "text-zinc-300 hover:bg-white/5"
                  }`}
                  aria-current={tab === k ? "page" : undefined}
                  title="Можно перетащить, чтобы изменить порядок"
                >
                  <GripVertical size={15} className="shrink-0 cursor-grab text-zinc-600 active:cursor-grabbing" aria-hidden="true" />
                  <Icon size={16} className="shrink-0" />
                  <span className="truncate">{label}</span>
                  {k === "leads" && newLeads > 0 && (
                    <span className="ml-auto rounded-full bg-neon px-2 text-[10px] font-bold text-black">{newLeads}</span>
                  )}
                </button>
                {indicator === "after" && <span className="pointer-events-none absolute -bottom-1 left-1 right-1 z-10 h-0.5 rounded-full bg-neon shadow-[0_0_8px_#91EF4D]" />}
              </div>
            );
          })}
        </nav>
        <div className="mt-4 space-y-1 border-t border-line pt-4 text-sm lg:mt-8">
          <Link to="/" className="block rounded-lg px-3 py-2 text-zinc-400 hover:text-neon">На сайт</Link>
          <button onClick={onLogout} className="flex items-center gap-2 rounded-lg px-3 py-2 text-zinc-400 hover:text-red-400">
            <LogOut size={14} /> Выйти
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-8">
        {tab === "dash" && <Dashboard go={setTab} />}
        {tab === "products" && <Products />}
        {tab === "cats" && <Categories />}
        {tab === "projects" && <Projects />}
        {tab === "solutions" && <SolutionsPanel />}
        {tab === "system" && <SystemBlockPanel />}
        {tab === "mount" && <MountPanel />}
        {tab === "design" && <DesignPanel />}
        {tab === "nav" && <NavPanel />}
        {tab === "home" && <HomeVisualsPanel />}
        {tab === "brands" && <BrandsPanel />}
        {tab === "blocks" && <HomeBlocksPanel />}
        {tab === "footer" && <FooterPanel />}
        {tab === "staff" && <StaffPanel />}
        {tab === "leads" && <Leads />}
        {tab !== "brands" && tab !== "blocks" && tab !== "system" && tab !== "footer" && <SaveBar hint="Разделы сохраняются в базу сайта целиком. Кнопка фиксирует все изменения." />}
      </main>
    </div>
  );
}

function Dashboard({ go }: { go: (t: Tab) => void }) {
  const db = useDB();
  const brands = new Set(db.products.map((p) => p.brand).filter(Boolean)).size;
  const stats: [string, number, Tab?][] = [
    ["Товары", db.products.length, "products"],
    ["Категории", db.categories.length, "cats"],
    ["Проекты", (db.projects ?? []).length, "projects"],
    ["Бренды", brands],
    ["Заявки", db.leads.length, "leads"],
    ["В наличии", db.products.filter((p) => p.inStock).length],
  ];
  return (
    <div>
      <h1 className="font-display text-2xl font-black uppercase">
        GSETUP <span className="text-neon">Admin</span>
      </h1>
      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3">
        {stats.map(([t, n, tab]) => (
          <button
            key={t}
            onClick={() => tab && go(tab)}
            className="card p-5 text-left transition hover:border-neon/50"
          >
            <div className="text-xs uppercase tracking-wider text-zinc-500">{t}</div>
            <div className="font-display mt-2 text-4xl font-black text-neon">{n}</div>
          </button>
        ))}
      </div>
      <h2 className="font-display mb-3 mt-10 text-lg font-extrabold uppercase">Товары по категориям</h2>
      <div className="card divide-y divide-line">
        {db.categories.map((c) => (
          <div key={c.id} className="flex justify-between px-4 py-3 text-sm">
            <span>{c.emoji} {c.name}</span>
            <span className="text-zinc-400">{db.products.filter((p) => p.categoryId === c.id).length}</span>
          </div>
        ))}
      </div>
      <div className="card mt-8 border-yellow-500/30 p-4 text-xs leading-relaxed text-zinc-400">
        <b className="text-yellow-300">Демо-режим.</b> Данные и фото сейчас хранятся в браузере. Чтобы каталог и заявки были общими для всех посетителей и сотрудников,
        нужно подключить серверную часть на хостинге (API + база данных). Интерфейс админки уже готов к этому.
        <div className="mt-3">
          <button
            onClick={() => confirm("Сбросить каталог к демо-данным?") && actions.resetDemo()}
            className="rounded-md border border-white/10 px-3 py-1.5 text-zinc-300 hover:border-red-400 hover:text-red-400"
          >
            Сбросить к демо-данным
          </button>
        </div>
      </div>
    </div>
  );
}

/* ==================== ТОВАРЫ ==================== */

function Products() {
  const db = useDB();
  const [edit, setEdit] = useState<Product | null>(null);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const list = db.products.filter(
    (p) => (!cat || p.categoryId === cat) && `${p.name} ${p.sku} ${p.brand}`.toLowerCase().includes(q.toLowerCase()),
  );
  const blank = (): Product => ({
    id: uid(),
    name: "",
    sku: "",
    brand: "",
    categoryId: db.categories[0]?.id || "",
    type: "",
    length: "",
    matter: false,
    chroma: false,
    price: 0,
    inStock: true,
    hidden: false,
    images: [],
    short: "",
    description: "",
    specs: [],
    compat: [],
    tags: [],
    manufacturerUrl: "",
    seoTitle: "",
    seoDesc: "",
  });
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-black uppercase">Товары</h1>
        <button onClick={() => setEdit(blank())} className="btn-neon flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs">
          <Plus size={14} /> Добавить товар
        </button>
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <input className="input max-w-xs" placeholder="Поиск…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input !w-auto" value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="">Все категории</option>
          {db.categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>
      <div className="card scrollbar-thin mt-5 overflow-x-auto">
        <table className="w-full min-w-[820px] text-sm">
          <thead className="border-b border-line text-left text-[11px] uppercase tracking-wider text-zinc-500">
            <tr>
              <th className="p-3">Товар</th>
              <th className="p-3">Категория</th>
              <th className="p-3">Цена</th>
              <th className="p-3">Наличие</th>
              <th className="p-3 text-right">Действия</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {list.map((p) => (
              <tr key={p.id} className={p.hidden ? "opacity-50" : ""}>
                <td className="p-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md bg-white/5">
                      {p.images[0] && <img src={p.images[0]} alt="" className="h-full w-full object-cover" />}
                    </div>
                    <div>
                      <div className="font-semibold">{p.name}</div>
                      <div className="text-[11px] text-zinc-500">{p.brand} · {p.sku}</div>
                    </div>
                  </div>
                </td>
                <td className="p-3 text-zinc-400">{db.categories.find((c) => c.id === p.categoryId)?.name}</td>
                <td className="p-3">
                  <input
                    className="input !w-28 !py-1.5"
                    type="number"
                    defaultValue={p.price}
                    onBlur={(e) => +e.target.value !== p.price && actions.patchProduct(p.id, { price: +e.target.value })}
                  />
                </td>
                <td className="p-3">
                  <button
                    onClick={() => actions.patchProduct(p.id, { inStock: !p.inStock })}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold ${p.inStock ? "bg-neon/20 text-neon" : "bg-zinc-800 text-zinc-400"}`}
                  >
                    {p.inStock ? "В наличии" : "Нет"}
                  </button>
                </td>
                <td className="p-3">
                  <div className="flex justify-end gap-1 text-zinc-400">
                    <IconBtn title={p.hidden ? "Показать" : "Скрыть"} onClick={() => actions.patchProduct(p.id, { hidden: !p.hidden })}>
                      {p.hidden ? <EyeOff size={16} /> : <Eye size={16} />}
                    </IconBtn>
                    <IconBtn title="Изменить" onClick={() => setEdit(p)}><Pencil size={16} /></IconBtn>
                    <IconBtn
                      title="Удалить"
                      danger
                      onClick={() => confirm(`Удалить «${p.name}»?`) && actions.deleteProduct(p.id)}
                    >
                      <Trash2 size={16} />
                    </IconBtn>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!list.length && <div className="p-8 text-center text-zinc-500">Ничего нет</div>}
      </div>
      {edit && <ProductEditor initial={edit} onClose={() => setEdit(null)} />}
    </div>
  );
}

function ProductEditor({ initial, onClose }: { initial: Product; onClose: () => void }) {
  const db = useDB();
  const [p, setP] = useState<Product>(initial);
  const [compat, setCompat] = useState(initial.compat.join(", "));
  const [tags, setTags] = useState(initial.tags.join(", "));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const set = <K extends keyof Product>(k: K, v: Product[K]) => setP((s) => ({ ...s, [k]: v }));
  const split = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    setErr("");
    try {
      const out: string[] = [];
      for (const f of Array.from(files)) out.push(await compressImage(f));
      setP((s) => ({ ...s, images: [...s.images, ...out] }));
    } catch (reason) {
      setErr(reason instanceof Error ? reason.message : "Не удалось загрузить изображение.");
    } finally {
      setBusy(false);
    }
  };

  const save = (e: FormEvent) => {
    e.preventDefault();
    const manufacturerUrl = p.manufacturerUrl.trim();
    if (manufacturerUrl && !isSafeHttpUrl(manufacturerUrl)) {
      setErr("Ссылка на производителя должна начинаться с http:// или https://");
      return;
    }
    actions.saveProduct({ ...p, manufacturerUrl, compat: split(compat), tags: split(tags), specs: p.specs.filter((s) => s.k.trim()) });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 p-3 backdrop-blur-sm md:p-8">
      <form onSubmit={save} className="card mx-auto max-w-3xl space-y-6 p-5 md:p-7">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-black uppercase">
            {db.products.some((x) => x.id === p.id) ? "Редактировать товар" : "Новый товар"}
          </h2>
          <button type="button" onClick={onClose}><X /></button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Название" className="md:col-span-2">
            <input required className="input" value={p.name} onChange={(e) => set("name", e.target.value)} />
          </Field>
          <Field label="Артикул">
            <input className="input" value={p.sku} onChange={(e) => set("sku", e.target.value)} />
          </Field>
          <Field label="Бренд">
            <input className="input" list="brands" value={p.brand} onChange={(e) => set("brand", e.target.value)} />
            <datalist id="brands">
              {[...new Set(db.products.map((x) => x.brand))].map((b) => (
                <option key={b} value={b} />
              ))}
            </datalist>
          </Field>
          <Field label="Категория">
            <select className="input" value={p.categoryId} onChange={(e) => set("categoryId", e.target.value)}>
              {db.categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Тип (LED Strip, Neon Rope…)">
            <input className="input" value={p.type} onChange={(e) => set("type", e.target.value)} />
          </Field>
          <Field label="Длина (например, 5 м)">
            <input className="input" value={p.length} onChange={(e) => set("length", e.target.value)} />
          </Field>
          <Field label="Цена, ₽ (0 = по запросу)">
            <input className="input" type="number" value={p.price} onChange={(e) => set("price", +e.target.value)} />
          </Field>
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-3 text-sm">
          {(
            [
              ["inStock", "В наличии"],
              ["hidden", "Скрыть на сайте"],
              ["matter", "Matter"],
              ["chroma", "Razer Chroma"],
            ] as const
          ).map(([k, t]) => (
            <label key={k} className="flex cursor-pointer items-center gap-2">
              <input type="checkbox" className="h-4 w-4 accent-[#91EF4D]" checked={p[k]} onChange={(e) => set(k, e.target.checked)} />
              {t}
            </label>
          ))}
        </div>

        <div>
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            Фотографии (первое — основное)
          </div>
          <div className="flex flex-wrap gap-3">
            {p.images.map((src, i) => (
              <div key={i} className="group relative h-24 w-28 overflow-hidden rounded-lg border border-line">
                <img src={src} alt="" className="h-full w-full object-cover" />
                {i === 0 && <span className="absolute left-1 top-1 rounded bg-neon px-1.5 text-[9px] font-bold text-black">ОСНОВНОЕ</span>}
                <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/70 p-1 opacity-0 transition group-hover:opacity-100">
                  {i > 0 ? (
                    <button
                      type="button"
                      className="text-[10px] text-neon"
                      onClick={() => set("images", [src, ...p.images.filter((_, j) => j !== i)])}
                    >
                      Основным
                    </button>
                  ) : (
                    <span />
                  )}
                  <button type="button" className="text-red-400" onClick={() => set("images", p.images.filter((_, j) => j !== i))}>
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
            <label className="grid h-24 w-28 cursor-pointer place-items-center rounded-lg border border-dashed border-zinc-600 text-center text-[11px] text-zinc-400 hover:border-neon hover:text-neon">
              <div>
                <ImagePlus className="mx-auto mb-1" size={20} />
                {busy ? "Обработка…" : "Загрузить"}
              </div>
              <input type="file" accept="image/*" multiple hidden onChange={(e) => upload(e.target.files)} />
            </label>
          </div>
          <div className="mt-2 text-[11px] text-zinc-500">Фото автоматически сжимаются до 1200 px для быстрой загрузки сайта.</div>
        </div>

        <Field label="Короткое описание">
          <input className="input" value={p.short} onChange={(e) => set("short", e.target.value)} />
        </Field>
        <Field label="Полное описание">
          <textarea className="input min-h-28" value={p.description} onChange={(e) => set("description", e.target.value)} />
        </Field>

        <div>
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Характеристики</div>
          <div className="space-y-2">
            {p.specs.map((s, i) => (
              <div key={i} className="flex gap-2">
                <input
                  className="input"
                  placeholder="Параметр"
                  value={s.k}
                  onChange={(e) => set("specs", p.specs.map((x, j) => (j === i ? { ...x, k: e.target.value } : x)))}
                />
                <input
                  className="input"
                  placeholder="Значение"
                  value={s.v}
                  onChange={(e) => set("specs", p.specs.map((x, j) => (j === i ? { ...x, v: e.target.value } : x)))}
                />
                <button type="button" className="px-2 text-zinc-500 hover:text-red-400" onClick={() => set("specs", p.specs.filter((_, j) => j !== i))}>
                  <X size={16} />
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            className="mt-2 text-xs text-neon hover:underline"
            onClick={() => set("specs", [...p.specs, { k: "", v: "" }])}
          >
            + Добавить характеристику
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Совместимость (через запятую)">
            <input className="input" placeholder="Alexa, Google, Yandex" value={compat} onChange={(e) => setCompat(e.target.value)} />
          </Field>
          <Field label="Теги (через запятую)">
            <input className="input" value={tags} onChange={(e) => setTags(e.target.value)} />
          </Field>
          <Field label="Ссылка на производителя" className="md:col-span-2">
            <input className="input" type="url" placeholder="https://" value={p.manufacturerUrl} onChange={(e) => set("manufacturerUrl", e.target.value)} />
          </Field>
          <Field label="SEO title" className="md:col-span-2">
            <input className="input" value={p.seoTitle} onChange={(e) => set("seoTitle", e.target.value)} />
          </Field>
          <Field label="SEO description" className="md:col-span-2">
            <textarea className="input" value={p.seoDesc} onChange={(e) => set("seoDesc", e.target.value)} />
          </Field>
        </div>

        {err && <p className="text-xs text-red-400">{err}</p>}

        <div className="flex justify-end gap-3 border-t border-line pt-5">
          <button type="button" onClick={onClose} className="rounded-lg border border-white/10 px-5 py-2.5 text-xs text-zinc-300">
            Отмена
          </button>
          <button className="btn-neon rounded-lg px-6 py-2.5 text-xs">Сохранить</button>
        </div>
      </form>
    </div>
  );
}

/* ==================== КАТЕГОРИИ ==================== */

function Categories() {
  const db = useDB();
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("📦");
  const add = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const c: Category = { id: uid(), name: name.trim(), emoji, order: db.categories.length + 1 };
    actions.saveCategory(c);
    setName("");
  };
  const sorted = [...db.categories].sort((a, b) => a.order - b.order);
  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-2xl font-black uppercase">Категории</h1>
      <form onSubmit={add} className="mt-5 flex gap-2">
        <input className="input !w-16 text-center" value={emoji} onChange={(e) => setEmoji(e.target.value)} />
        <input className="input" placeholder="Название новой категории" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn-neon shrink-0 rounded-lg px-5 text-xs">Добавить</button>
      </form>
      <div className="card mt-5 divide-y divide-line">
        {sorted.map((c, i) => {
          const n = db.products.filter((p) => p.categoryId === c.id).length;
          return (
            <div key={c.id} className="flex items-center gap-2 px-3 py-2.5">
              <input
                className="input !w-14 !bg-transparent text-center"
                defaultValue={c.emoji}
                onBlur={(e) => actions.saveCategory({ ...c, emoji: e.target.value })}
              />
              <input
                className="input !bg-transparent"
                defaultValue={c.name}
                onBlur={(e) => e.target.value.trim() && actions.saveCategory({ ...c, name: e.target.value.trim() })}
              />
              <span className="w-20 shrink-0 text-right text-xs text-zinc-500">{n} тов.</span>
              <IconBtn title="Вверх" onClick={() => actions.moveCategory(c.id, -1)}>
                <ArrowUp size={15} className={i === 0 ? "opacity-20" : ""} />
              </IconBtn>
              <IconBtn title="Вниз" onClick={() => actions.moveCategory(c.id, 1)}>
                <ArrowDown size={15} className={i === sorted.length - 1 ? "opacity-20" : ""} />
              </IconBtn>
              <IconBtn
                title="Удалить"
                danger
                onClick={() => {
                  if (n) return alert("Сначала перенесите или удалите товары этой категории.");
                  if (confirm(`Удалить категорию «${c.name}»?`)) actions.deleteCategory(c.id);
                }}
              >
                <Trash2 size={15} />
              </IconBtn>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ==================== ПРОЕКТЫ ==================== */

function Projects() {
  const db = useDB();
  const list = [...(db.projects ?? [])].sort((a, b) => a.order - b.order);
  const [edit, setEdit] = useState<Project | null>(null);
  const blank = (): Project => ({
    id: uid(),
    slug: "",
    title: "",
    subtitle: "",
    category: "",
    coverPosition: "center",
    summary: "",
    task: "",
    solutions: [],
    result: "",
    gallery: [],
    hidden: false,
    order: list.length + 1,
  });
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-black uppercase">Проекты</h1>
        <button onClick={() => setEdit(blank())} className="btn-neon flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs">
          <Plus size={14} /> Добавить проект
        </button>
      </div>
      <p className="mt-2 text-xs text-zinc-500">
        Проекты отображаются на главной (до 5 первых) и на странице{" "}
        <Link to="/projects" target="_blank" rel="noreferrer" className="text-neon hover:underline">/projects</Link>.
      </p>

      {list.length === 0 ? (
        <div className="card mt-6 p-10 text-center text-zinc-500">Проектов пока нет. Нажмите «Добавить проект».</div>
      ) : (
        <div className="card mt-5 divide-y divide-line">
          {list.map((p, i) => (
            <div key={p.id} className={`flex flex-wrap items-center gap-3 p-3 ${p.hidden ? "opacity-50" : ""}`}>
              <div className="h-14 w-20 shrink-0 overflow-hidden rounded-md bg-white/5">
                {p.gallery[0] && <img src={p.gallery[0].src} alt="" className="h-full w-full object-cover" />}
              </div>
              <div className="min-w-[180px] flex-1">
                <div className="font-semibold">{p.title || "(без названия)"}</div>
                <div className="text-[11px] text-zinc-500">/{p.slug || "—"} · {p.gallery.length} фото{p.category ? ` · ${p.category}` : ""}</div>
              </div>
              <div className="flex items-center gap-1 text-zinc-400">
                <IconBtn title="Вверх" onClick={() => actions.moveProject(p.id, -1)}>
                  <ArrowUp size={15} className={i === 0 ? "opacity-20" : ""} />
                </IconBtn>
                <IconBtn title="Вниз" onClick={() => actions.moveProject(p.id, 1)}>
                  <ArrowDown size={15} className={i === list.length - 1 ? "opacity-20" : ""} />
                </IconBtn>
                <IconBtn
                  title={p.hidden ? "Показать" : "Скрыть"}
                  onClick={() => actions.patchProject(p.id, { hidden: !p.hidden })}
                >
                  {p.hidden ? <EyeOff size={16} /> : <Eye size={16} />}
                </IconBtn>
                <IconBtn title="Изменить" onClick={() => setEdit(p)}><Pencil size={16} /></IconBtn>
                <IconBtn
                  title="Удалить"
                  danger
                  onClick={() => confirm(`Удалить проект «${p.title}»?`) && actions.deleteProject(p.id)}
                >
                  <Trash2 size={16} />
                </IconBtn>
              </div>
            </div>
          ))}
        </div>
      )}

      {edit && <ProjectEditor initial={edit} onClose={() => setEdit(null)} />}
    </div>
  );
}

function makeSlug(input: string): string {
  const map: Record<string, string> = {
    а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "y",
    к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f",
    х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
  };
  return input
    .toLowerCase()
    .split("")
    .map((ch) => map[ch] ?? ch)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function ProjectEditor({ initial, onClose }: { initial: Project; onClose: () => void }) {
  const db = useDB();
  const [p, setP] = useState<Project>(initial);
  const [solutionsText, setSolutionsText] = useState(initial.solutions.join("\n"));
  const [err, setErr] = useState("");

  const set = <K extends keyof Project>(k: K, v: Project[K]) => setP((s) => ({ ...s, [k]: v }));

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setErr("");
    try {
      const added: { src: string; alt: string }[] = [];
      for (const f of Array.from(files)) added.push({ src: await compressImage(f), alt: f.name.replace(/\.[^.]+$/, "") });
      setP((s) => ({ ...s, gallery: [...s.gallery, ...added] }));
    } catch (reason) {
      setErr(reason instanceof Error ? reason.message : "Не удалось загрузить изображение.");
    }
  };

  const save = (e: FormEvent) => {
    e.preventDefault();
    setErr("");
    const title = p.title.trim();
    if (!title) return setErr("Укажите название проекта");
    const slug = (p.slug || makeSlug(title)).trim();
    if (!slug) return setErr("Укажите адрес (slug) проекта");
    const duplicate = (db.projects ?? []).some((x) => x.id !== p.id && x.slug === slug);
    if (duplicate) return setErr("Проект с таким адресом уже существует");
    const solutions = solutionsText.split("\n").map((s) => s.trim()).filter(Boolean);
    actions.saveProject({ ...p, title, slug, solutions });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 p-3 backdrop-blur-sm md:p-8">
      <form onSubmit={save} className="card mx-auto max-w-3xl space-y-6 p-5 md:p-7">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-black uppercase">
            {db.projects.some((x) => x.id === p.id) ? "Редактировать проект" : "Новый проект"}
          </h2>
          <button type="button" onClick={onClose}><X /></button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Название" className="md:col-span-2">
            <input required className="input" value={p.title} onChange={(e) => set("title", e.target.value)} />
          </Field>
          <Field label="Подзаголовок">
            <input className="input" value={p.subtitle} onChange={(e) => set("subtitle", e.target.value)} />
          </Field>
          <Field label="Категория">
            <input className="input" list="project-categories" value={p.category} onChange={(e) => set("category", e.target.value)} />
            <datalist id="project-categories">
              {[...new Set((db.projects ?? []).map((x) => x.category).filter(Boolean))].map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </Field>
          <Field label="Адрес (slug)" className="md:col-span-2">
            <input
              className="input"
              placeholder="gaming-room"
              value={p.slug}
              onChange={(e) => set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))}
            />
          </Field>
          <Field label="Положение обложки" className="md:col-span-2">
            <select className="input" value={p.coverPosition} onChange={(e) => set("coverPosition", e.target.value)}>
              <option value="center">По центру</option>
              <option value="top">Сверху</option>
              <option value="bottom">Снизу</option>
              <option value="30% 50%">Левая часть</option>
              <option value="70% 50%">Правая часть</option>
            </select>
          </Field>
        </div>

        <div>
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Галерея проекта</div>
          <div className="flex flex-wrap gap-3">
            {p.gallery.map((img, i) => (
              <div key={i} className="group relative w-40 overflow-hidden rounded-lg border border-line">
                <div className="relative aspect-[4/3] bg-white/5">
                  <img src={img.src} alt="" className="h-full w-full object-cover" />
                  {i === 0 && <span className="absolute left-1 top-1 rounded bg-neon px-1.5 text-[9px] font-bold text-black">ОБЛОЖКА</span>}
                </div>
                <input
                  className="input !rounded-none !border-x-0 !border-b-0 !py-1.5 text-[11px]"
                  value={img.alt}
                  placeholder="Подпись"
                  onChange={(e) => set("gallery", p.gallery.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)))}
                />
                <div className="flex items-center justify-between gap-1 bg-black/60 px-1 py-1">
                  <div className="flex gap-1">
                    <button
                      type="button"
                      disabled={i === 0}
                      className="rounded p-1 text-zinc-400 hover:text-neon disabled:opacity-30"
                      title="Переместить влево"
                      onClick={() => {
                        const next = [...p.gallery];
                        [next[i - 1], next[i]] = [next[i], next[i - 1]];
                        set("gallery", next);
                      }}
                    >
                      <ArrowUp size={13} className="-rotate-90" />
                    </button>
                    <button
                      type="button"
                      disabled={i === p.gallery.length - 1}
                      className="rounded p-1 text-zinc-400 hover:text-neon disabled:opacity-30"
                      title="Переместить вправо"
                      onClick={() => {
                        const next = [...p.gallery];
                        [next[i + 1], next[i]] = [next[i], next[i + 1]];
                        set("gallery", next);
                      }}
                    >
                      <ArrowDown size={13} className="-rotate-90" />
                    </button>
                  </div>
                  <button type="button" className="rounded p-1 text-red-400" onClick={() => set("gallery", p.gallery.filter((_, j) => j !== i))}>
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
            <label className="grid aspect-[4/3] w-40 cursor-pointer place-items-center rounded-lg border border-dashed border-zinc-600 text-center text-[11px] text-zinc-400 hover:border-neon hover:text-neon">
              <div>
                <ImagePlus className="mx-auto mb-1" size={22} />
                Загрузить фото
              </div>
              <input type="file" accept="image/*" multiple hidden onChange={(e) => upload(e.target.files)} />
            </label>
          </div>
        </div>

        <Field label="Короткое описание (анонс)">
          <textarea className="input min-h-16" value={p.summary} onChange={(e) => set("summary", e.target.value)} />
        </Field>
        <Field label="Задача">
          <textarea className="input min-h-20" value={p.task} onChange={(e) => set("task", e.target.value)} />
        </Field>
        <Field label="Что сделано (каждый пункт с новой строки)">
          <textarea className="input min-h-28" value={solutionsText} onChange={(e) => setSolutionsText(e.target.value)} />
        </Field>
        <Field label="Результат">
          <textarea className="input min-h-20" value={p.result} onChange={(e) => set("result", e.target.value)} />
        </Field>

        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" className="h-4 w-4 accent-[#91EF4D]" checked={p.hidden} onChange={(e) => set("hidden", e.target.checked)} />
          Скрыть проект на сайте
        </label>

        {err && <p className="text-xs text-red-400">{err}</p>}

        <div className="flex justify-end gap-3 border-t border-line pt-5">
          <button type="button" onClick={onClose} className="rounded-lg border border-white/10 px-5 py-2.5 text-xs text-zinc-300">
            Отмена
          </button>
          <button className="btn-neon rounded-lg px-6 py-2.5 text-xs">Сохранить</button>
        </div>
      </form>
    </div>
  );
}

/* ==================== РЕШЕНИЯ ==================== */

function SolutionsPanel() {
  const db = useDB();
  const [error, setError] = useState("");
  const solutions = [...(db.solutions ?? [])].sort((a, b) => a.order - b.order);
  const stats = [...(db.stats ?? [])].sort((a, b) => a.order - b.order);

  const add = () =>
    actions.saveSolution({
      id: uid(),
      title: "Новый раздел",
      text: "Описание решения",
      image: assetUrl("/images/sol-gaming-room.jpg"),
      to: "/catalog",
      order: solutions.length + 1,
      hidden: false,
    });

  const setImage = async (id: string, file: File | undefined) => {
    if (!file) return;
    setError("");
    try {
      const src = await compressImage(file);
      const target = solutions.find((s) => s.id === id);
      if (target) actions.saveSolution({ ...target, image: src });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось загрузить изображение.");
    }
  };

  const update = (item: Solution, patch: Partial<Solution>) => actions.saveSolution({ ...item, ...patch });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-black uppercase">Решения и инфографика</h1>
        <button onClick={add} className="btn-neon flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs">
          <Plus size={14} /> Добавить решение
        </button>
      </div>
      <p className="mt-2 text-xs text-zinc-500">
        Решения и цифры отображаются на главной странице. Изображение можно загрузить с компьютера или указать путь, например{" "}
        <code className="text-zinc-400">/images/filename.jpg</code>.
      </p>
      {error && <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-300">{error}</div>}

      <div className="mt-5 space-y-3">
        {solutions.map((s, i) => (
          <div key={s.id} className={`card p-4 ${s.hidden ? "opacity-50" : ""}`}>
            <div className="flex flex-wrap gap-4">
              <div className="flex flex-col gap-2">
                <div className="h-24 w-32 overflow-hidden rounded-lg border border-line bg-white/5">
                  <img src={s.image} alt="" className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.display = "none"; }} />
                </div>
                <label className="btn-outline cursor-pointer rounded-md py-1.5 text-center text-[10px]">
                  Заменить фото
                  <input type="file" accept="image/*" hidden onChange={(e) => setImage(s.id, e.target.files?.[0])} />
                </label>
              </div>
              <div className="min-w-[240px] flex-1 space-y-2">
                <Field label="Заголовок">
                  <input className="input" defaultValue={s.title} onBlur={(e) => update(s, { title: e.target.value })} />
                </Field>
                <Field label="Подпись">
                  <input className="input" defaultValue={s.text} onBlur={(e) => update(s, { text: e.target.value })} />
                </Field>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Field label="Ссылка при клике">
                    <input className="input" defaultValue={s.to} placeholder="/catalog" onBlur={(e) => update(s, { to: e.target.value })} />
                  </Field>
                  <Field label="Изображение (путь)">
                    <input className="input" defaultValue={s.image} onBlur={(e) => update(s, { image: e.target.value })} />
                  </Field>
                </div>
              </div>
              <div className="flex items-start gap-1 text-zinc-400">
                <IconBtn title="Вверх" onClick={() => actions.moveSolution(s.id, -1)}>
                  <ArrowUp size={16} className={i === 0 ? "opacity-20" : ""} />
                </IconBtn>
                <IconBtn title="Вниз" onClick={() => actions.moveSolution(s.id, 1)}>
                  <ArrowDown size={16} className={i === solutions.length - 1 ? "opacity-20" : ""} />
                </IconBtn>
                <IconBtn title={s.hidden ? "Показать" : "Скрыть"} onClick={() => update(s, { hidden: !s.hidden })}>
                  {s.hidden ? <EyeOff size={16} /> : <Eye size={16} />}
                </IconBtn>
                <IconBtn title="Удалить" danger onClick={() => confirm(`Удалить решение «${s.title}»?`) && actions.deleteSolution(s.id)}>
                  <Trash2 size={16} />
                </IconBtn>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-black uppercase">Инфографика на главной</h2>
        <button
          onClick={() => actions.saveStat({ id: uid(), number: "0", suffix: "+", label: "описание показателя", order: stats.length + 1 })}
          className="btn-outline flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs"
        >
          <Plus size={14} /> Добавить показатель
        </button>
      </div>
      <div className="mt-4 space-y-2">
        {stats.map((s: Stat) => (
          <div key={s.id} className="card flex flex-wrap items-end gap-3 p-3">
            <Field label="Число" className="w-32">
              <input className="input" defaultValue={s.number} onBlur={(e) => actions.saveStat({ ...s, number: e.target.value })} />
            </Field>
            <Field label="Суффикс" className="w-24">
              <input className="input" defaultValue={s.suffix} placeholder="+ / % / лет" onBlur={(e) => actions.saveStat({ ...s, suffix: e.target.value })} />
            </Field>
            <Field label="Подпись" className="min-w-[220px] flex-1">
              <input className="input" defaultValue={s.label} onBlur={(e) => actions.saveStat({ ...s, label: e.target.value })} />
            </Field>
            <IconBtn title="Удалить" danger onClick={() => actions.deleteStat(s.id)}>
              <Trash2 size={16} />
            </IconBtn>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ==================== МОНТАЖ ==================== */

function MountPanel() {
  const db = useDB();
  const list = [...(db.mount ?? [])].sort((a, b) => a.order - b.order);

  const add = () =>
    actions.saveMount({
      id: uid(),
      name: "Новая работа",
      price: "от 1 000",
      unit: "₽ / шт.",
      description: "Описание работы",
      features: [],
      order: list.length + 1,
      hidden: false,
    });

  const update = (id: string, patch: Partial<(typeof list)[number]>) => {
    const item = list.find((x) => x.id === id);
    if (item) actions.saveMount({ ...item, ...patch });
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-black uppercase">Монтаж оборудования</h1>
        <button onClick={add} className="btn-neon flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs">
          <Plus size={14} /> Добавить работу
        </button>
      </div>
      <p className="mt-2 text-xs text-zinc-500">
        Управление ценами на монтаж для главной страницы и страницы <code className="text-zinc-400">/mounting</code>.
      </p>

      <div className="mt-5 space-y-3">
        {list.map((m, i) => (
          <div key={m.id} className={`card p-4 ${m.hidden ? "opacity-50" : ""}`}>
            <div className="flex flex-wrap gap-3">
              <Field label="Название работы" className="min-w-[220px] flex-1">
                <input className="input" defaultValue={m.name} onBlur={(e) => update(m.id, { name: e.target.value })} />
              </Field>
              <Field label="Цена" className="w-36">
                <input className="input" defaultValue={m.price} placeholder="от 650" onBlur={(e) => update(m.id, { price: e.target.value })} />
              </Field>
              <Field label="Единица" className="w-32">
                <input className="input" defaultValue={m.unit} placeholder="₽ / м" onBlur={(e) => update(m.id, { unit: e.target.value })} />
              </Field>
            </div>
            <div className="mt-3 flex flex-wrap gap-3">
              <Field label="Описание" className="min-w-[260px] flex-1">
                <textarea className="input min-h-16" defaultValue={m.description} onBlur={(e) => update(m.id, { description: e.target.value })} />
              </Field>
              <Field label="Что входит (каждый пункт с новой строки)" className="min-w-[260px] flex-1">
                <textarea
                  className="input min-h-16"
                  defaultValue={m.features.join("\n")}
                  onBlur={(e) => update(m.id, { features: e.target.value.split("\n").map((x) => x.trim()).filter(Boolean) })}
                />
              </Field>
            </div>
            <div className="mt-2 flex items-center justify-end gap-1 text-zinc-400">
              <IconBtn title="Вверх" onClick={() => actions.moveMount(m.id, -1)}>
                <ArrowUp size={15} className={i === 0 ? "opacity-20" : ""} />
              </IconBtn>
              <IconBtn title="Вниз" onClick={() => actions.moveMount(m.id, 1)}>
                <ArrowDown size={15} className={i === list.length - 1 ? "opacity-20" : ""} />
              </IconBtn>
              <IconBtn title={m.hidden ? "Показать" : "Скрыть"} onClick={() => update(m.id, { hidden: !m.hidden })}>
                {m.hidden ? <EyeOff size={16} /> : <Eye size={16} />}
              </IconBtn>
              <IconBtn title="Удалить" danger onClick={() => confirm(`Удалить «${m.name}»?`) && actions.deleteMount(m.id)}>
                <Trash2 size={16} />
              </IconBtn>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ==================== ПРОЕКТИРОВАНИЕ ==================== */

function DesignPanel() {
  const db = useDB();
  const [draft, setDraft] = useState<DesignPage>(() => JSON.parse(JSON.stringify(db.design)));
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const update = <K extends keyof DesignPage>(key: K, val: DesignPage[K]) => {
    setDraft((prev) => ({ ...prev, [key]: val }));
    setSaved(false);
  };

  const updateZone = (index: number, patch: Partial<DesignSection>) => {
    setDraft((prev) => {
      const nextZones = [...prev.sections];
      nextZones[index] = { ...nextZones[index], ...patch };
      return { ...prev, sections: nextZones };
    });
    setSaved(false);
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      actions.patchDesign(draft);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не удалось сохранить настройки");
    }
  };

  const handleReset = () => {
    if (confirm("Сбросить блок «Проектирование» к исходным настройкам?")) {
      actions.resetDesign();
      setDraft(JSON.parse(JSON.stringify(SEED_DESIGN)));
      setError("");
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    }
  };

  return (
    <form onSubmit={handleSave} className="max-w-4xl space-y-7 pb-20">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
        <div>
          <h1 className="font-display text-2xl font-black uppercase">Стоимость проектирования</h1>
          <p className="mt-1 text-xs text-zinc-400">Управление интерактивным постером, планом комнаты, зонами подсветки и текстами</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button type="button" onClick={handleReset} className="rounded-lg border border-line px-4 py-2 text-xs text-zinc-400 hover:border-white/30 hover:text-white">
            Сбросить к исходным
          </button>
          <button type="submit" className="btn-neon flex items-center gap-2 rounded-lg px-5 py-2 text-xs">
            <Save size={14} /> {saved ? "Сохранено!" : "Сохранить"}
          </button>
        </div>
      </div>

      {error && <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-300">{error}</div>}

      <div className="card space-y-4 p-5">
        <h2 className="font-display text-base font-extrabold uppercase text-white">1. Заголовки и тексты</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs text-zinc-400">Заголовок страницы</span>
            <input type="text" className="input text-xs" value={draft.title} onChange={(e) => update("title", e.target.value)} />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs text-zinc-400">Подзаголовок</span>
            <input type="text" className="input text-xs" value={draft.lead} onChange={(e) => update("lead", e.target.value)} />
          </label>
          <label className="block sm:col-span-2">
            <span className="mb-1 block text-xs text-zinc-400">Вступление</span>
            <textarea className="input min-h-20 text-xs" value={draft.intro} onChange={(e) => update("intro", e.target.value)} />
          </label>
        </div>
      </div>

      <div className="card space-y-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-extrabold uppercase text-white">2. Пакеты проектов</h2>
          <span className="text-[11px] text-zinc-500">Отображаются на странице /design</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {draft.tiers.map((tier, idx) => (
            <div key={tier.id} className="rounded-xl border border-line bg-black/40 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-display text-xs font-bold text-neon uppercase">{tier.name}</span>
                <button type="button" onClick={() => setDraft((prev) => ({ ...prev, tiers: prev.tiers.filter((_, i) => i !== idx) }))} className="text-zinc-500 hover:text-red-400">
                  <Trash2 size={14} />
                </button>
              </div>
              <label className="block">
                <span className="mb-1 block text-[10px] text-zinc-500">Название</span>
                <input type="text" className="input text-xs" value={tier.name} onChange={(e) => {
                  const next = [...draft.tiers];
                  next[idx] = { ...tier, name: e.target.value };
                  update("tiers", next);
                }} />
              </label>
              <label className="block">
                <span className="mb-1 block text-[10px] text-zinc-500">Цена</span>
                <input type="text" className="input text-xs" value={tier.price} onChange={(e) => {
                  const next = [...draft.tiers];
                  next[idx] = { ...tier, price: e.target.value };
                  update("tiers", next);
                }} />
              </label>
              <label className="block">
                <span className="mb-1 block text-[10px] text-zinc-500">Срок</span>
                <input type="text" className="input text-xs" value={tier.duration} onChange={(e) => {
                  const next = [...draft.tiers];
                  next[idx] = { ...tier, duration: e.target.value };
                  update("tiers", next);
                }} />
              </label>
              <label className="block">
                <span className="mb-1 block text-[10px] text-zinc-500">Что входит (каждый пункт с новой строки)</span>
                <textarea className="input min-h-20 text-xs" value={tier.includes.join("\n")} onChange={(e) => {
                  const next = [...draft.tiers];
                  next[idx] = { ...tier, includes: e.target.value.split("\n").map((x) => x.trim()).filter(Boolean) };
                  update("tiers", next);
                }} />
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input type="checkbox" className="h-4 w-4 accent-[#91EF4D]" checked={tier.popular} onChange={(e) => {
                  const next = [...draft.tiers];
                  next[idx] = { ...tier, popular: e.target.checked };
                  update("tiers", next);
                }} />
                Выделить пакет
              </label>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setDraft((prev) => ({ ...prev, tiers: [...prev.tiers, { id: uid(), name: "Новый пакет", price: "0 ₽", duration: "от 7 дней", includes: [], popular: false }] }))}
            className="btn-outline flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs"
          >
            <Plus size={14} /> Добавить пакет
          </button>
        </div>
      </div>

      <div className="card space-y-4 p-5">
        <h2 className="font-display text-base font-extrabold uppercase text-white">3. Проектные разделы</h2>
        <div className="space-y-3">
          {draft.sections.map((section, idx) => (
            <div key={section.id} className="rounded-lg border border-white/5 bg-black/20 p-3 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Раздел {idx + 1}</span>
                <button type="button" onClick={() => setDraft((prev) => ({ ...prev, sections: prev.sections.filter((_, i) => i !== idx) }))} className="text-zinc-500 hover:text-red-400">
                  <Trash2 size={14} />
                </button>
              </div>
              <label className="block">
                <span className="mb-1 block text-[10px] text-zinc-500">Название раздела</span>
                <input type="text" className="input text-xs" value={section.title} onChange={(e) => updateZone(idx, { title: e.target.value })} />
              </label>
              <label className="block">
                <span className="mb-1 block text-[10px] text-zinc-500">Описание</span>
                <input type="text" className="input text-xs" value={section.text} onChange={(e) => updateZone(idx, { text: e.target.value })} />
              </label>
              <label className="block">
                <span className="mb-1 block text-[10px] text-zinc-500">Изображение</span>
                <input type="text" className="input text-xs" value={section.image} onChange={(e) => updateZone(idx, { image: e.target.value })} />
              </label>
              <label className="btn-outline inline-flex cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 text-[10px]">
                <ImagePlus size={12} /> Загрузить фото
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setError("");
                    try {
                      const src = await compressImage(file, 1920, 0.85);
                      updateZone(idx, { image: src });
                    } catch (reason) {
                      setError(reason instanceof Error ? reason.message : "Не удалось загрузить изображение.");
                    }
                  }}
                />
              </label>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setDraft((prev) => ({ ...prev, sections: [...prev.sections, { id: uid(), title: "Новый раздел", text: "Описание раздела", image: assetUrl("/images/viz-3d.jpg") }] }))}
            className="btn-outline flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs"
          >
            <Plus size={14} /> Добавить раздел
          </button>
        </div>
      </div>

      <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neon/50 bg-[#07110c]/95 px-4 py-3.5 shadow-[0_0_40px_rgba(145,239,77,0.25)] backdrop-blur">
        <span className="text-xs text-zinc-300">
          {saved ? <b className="text-neon">✓ Изменения успешно сохранены!</b> : "Не забудьте сохранить изменения"}
        </span>
        <button type="submit" className="btn-neon flex items-center gap-2 rounded-lg px-6 py-2.5 text-xs">
          <Save size={15} /> Сохранить изменения
        </button>
      </div>
    </form>
  );
}

/* ==================== МЕНЮ ==================== */

function NavPanel() {
  const db = useDB();
  const list = [...(db.nav ?? [])].sort((a, b) => a.order - b.order);
  const [label, setLabel] = useState("");
  const [kind, setKind] = useState<NavItem["kind"]>("section");
  const [target, setTarget] = useState("solutions");
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<{ id: string; after: boolean } | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const move = (sourceId: string, targetId: string, after: boolean) => {
    if (sourceId === targetId) return;
    const next = [...list];
    const from = next.findIndex((item) => item.id === sourceId);
    if (from < 0) return;
    const [moving] = next.splice(from, 1);
    const destination = next.findIndex((item) => item.id === targetId);
    if (destination < 0) return;
    next.splice(destination + (after ? 1 : 0), 0, moving);
    actions.saveNavOrder(next.map((item, index) => ({ ...item, order: index + 1 })));
    setAnnouncement(`Порядок меню обновлён.`);
  };

  const moveOne = (index: number, direction: -1 | 1) => {
    const other = list[index + direction];
    if (!other) return;
    move(list[index].id, other.id, direction === 1);
  };

  const update = (item: NavItem, patch: Partial<NavItem>) => actions.saveNav({ ...item, ...patch });

  const add = (e: FormEvent) => {
    e.preventDefault();
    const name = label.trim();
    const to = target.trim();
    if (!name || !to) return;
    actions.saveNav({ id: uid(), label: name, kind, target: to, order: list.length + 1, hidden: false });
    setLabel("");
  };

  return (
    <div className="max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-black uppercase">Меню в шапке</h1>
        <button
          onClick={() => { if (confirm("Вернуть стандартное меню?")) { actions.resetNav(); setAnnouncement("Меню сброшено."); } }}
          className="rounded-lg border border-line px-4 py-2 text-xs text-zinc-400 hover:border-white/30 hover:text-white"
        >
          Сбросить к стандартному
        </button>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-zinc-500">
        Зажмите ручку слева и перетащите пункт между соседними строками. «Раздел» — переход к блоку на главной странице,
        «Страница» — переход на отдельную страницу.
      </p>

      <div className="mt-4 space-y-3">
        {list.map((n, i) => (
          <div
            key={n.id}
            className={`flex flex-col gap-3 rounded-lg border p-3 md:flex-row md:items-center ${n.hidden ? "opacity-50" : ""}`}
            draggable
            onDragStart={(event) => { event.dataTransfer.setData("text/plain", n.id); setDragId(n.id); }}
            onDragEnd={() => { setDragId(null); setDragOver(null); }}
            onDragOver={(event) => {
              event.preventDefault();
              const rect = event.currentTarget.getBoundingClientRect();
              setDragOver({ id: n.id, after: event.clientY > rect.top + rect.height / 2 });
            }}
            onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragOver((current) => current?.id === n.id ? null : current); }}
            onDrop={(event) => {
              event.preventDefault();
              const source = event.dataTransfer.getData("text/plain") || dragId;
              setDragId(null);
              setDragOver(null);
              if (source && source !== n.id) move(source, n.id, dragOver?.id === n.id ? dragOver.after : false);
            }}
          >
            <div className="flex items-center gap-2">
              <span className="cursor-grab text-zinc-600 hover:text-zinc-400" title="Перетащите"><GripVertical size={16} /></span>
              <input
                className="input md:max-w-[180px]"
                defaultValue={n.label}
                placeholder="Название"
                onBlur={(e) => e.target.value.trim() && update(n, { label: e.target.value.trim() })}
              />
            </div>
            <select
              className="input md:!w-auto"
              value={n.kind}
              onChange={(e) => {
                const next = e.target.value as NavItem["kind"];
                update(n, { kind: next, target: next === "section" ? "solutions" : "/catalog" });
              }}
            >
              <option value="section">Раздел</option>
              <option value="page">Страница</option>
            </select>
            {n.kind === "section" ? (
              <select className="input flex-1" value={n.target} onChange={(e) => update(n, { target: e.target.value })}>
                {NAV_SECTIONS.map((s) => (
                  <option key={s.id} value={s.id}>{s.title} — #{s.id}</option>
                ))}
              </select>
            ) : (
              <input
                className="input flex-1"
                list="nav-pages"
                defaultValue={n.target}
                placeholder="/catalog"
                onBlur={(e) => {
                  const v = e.target.value.trim() || "/catalog";
                  update(n, { target: v.startsWith("/") ? v : `/${v}` });
                }}
              />
            )}
            <div className="flex items-center gap-1 text-zinc-400">
              <IconBtn title="Вверх" onClick={() => moveOne(i, -1)}>
                <ArrowUp size={15} className={i === 0 ? "opacity-20" : ""} />
              </IconBtn>
              <IconBtn title="Вниз" onClick={() => moveOne(i, 1)}>
                <ArrowDown size={15} className={i === list.length - 1 ? "opacity-20" : ""} />
              </IconBtn>
              <IconBtn title={n.hidden ? "Показать" : "Скрыть"} onClick={() => update(n, { hidden: !n.hidden })}>
                {n.hidden ? <EyeOff size={16} /> : <Eye size={16} />}
              </IconBtn>
              <IconBtn title="Удалить" danger onClick={() => confirm(`Удалить пункт «${n.label}»?`) && actions.deleteNav(n.id)}>
                <Trash2 size={16} />
              </IconBtn>
            </div>
            {dragOver?.id === n.id && (
              <span className={`pointer-events-none absolute inset-x-0 h-0.5 bg-neon ${dragOver.after ? "bottom-0" : "top-0"}`} />
            )}
          </div>
        ))}
      </div>
      <p role="status" aria-live="polite" className="sr-only">{announcement}</p>

      <form onSubmit={add} className="card mt-5 space-y-2 p-4">
        <div className="font-display text-sm font-extrabold uppercase">Добавить пункт</div>
        <div className="flex flex-col gap-2 md:flex-row">
          <input
            className="input flex-1"
            placeholder="Название, например «Отзывы»"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
          <select className="input md:!w-auto" value={kind} onChange={(e) => setKind(e.target.value as NavItem["kind"])}>
            <option value="section">Раздел</option>
            <option value="page">Страница</option>
          </select>
          {kind === "section" ? (
            <select className="input flex-1" value={target} onChange={(e) => setTarget(e.target.value)}>
              {NAV_SECTIONS.map((s) => (
                <option key={s.id} value={s.id}>{s.title} — #{s.id}</option>
              ))}
            </select>
          ) : (
            <input className="input flex-1" list="nav-pages" placeholder="/catalog" value={target} onChange={(e) => setTarget(e.target.value)} />
          )}
          <button className="btn-neon flex shrink-0 items-center gap-2 rounded-lg px-5 py-2.5 text-xs">
            <Plus size={14} /> Добавить
          </button>
        </div>
      </form>
      <datalist id="nav-pages">
        {NAV_PAGES.map((p) => (
          <option key={p.to} value={p.to}>{p.title}</option>
        ))}
      </datalist>
    </div>
  );
}

/* ==================== ГЛАВНАЯ (КАРТИНКИ) ==================== */

const HERO_POSITIONS = [
  { value: "center", label: "По центру" },
  { value: "65% center", label: "Сдвиг вправо (как сейчас)" },
  { value: "35% center", label: "Сдвиг влево" },
  { value: "center top", label: "Верх кадра" },
  { value: "center bottom", label: "Низ кадра" },
];

function HomeVisualsPanel() {
  const db = useDB();
  const visuals = db.homeVisuals;
  const [busyHero, setBusyHero] = useState(false);
  const [busySystem, setBusySystem] = useState(false);
  const [systemPath, setSystemPath] = useState("");
  const [systemAlt, setSystemAlt] = useState("");
  const [error, setError] = useState("");

  if (!visuals) return <div className="card p-8 text-center text-sm text-zinc-500">Нет данных. Обновите страницу.</div>;

  const uploadHero = async (file: File | undefined) => {
    if (!file) return;
    setBusyHero(true);
    setError("");
    try {
      const src = await compressImage(file, 1920, 0.84);
      actions.patchHomeVisuals({ heroImage: src });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось загрузить изображение.");
    } finally {
      setBusyHero(false);
    }
  };

  const uploadSystem = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusySystem(true);
    setError("");
    try {
      const added: { src: string; alt: string }[] = [];
      for (const f of Array.from(files)) {
        const src = await compressImage(f, 1400, 0.84);
        added.push({ src, alt: f.name.replace(/\.[^.]+$/, "") });
      }
      actions.patchHomeVisuals({ systemImages: [...visuals.systemImages, ...added] });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось загрузить изображение.");
    } finally {
      setBusySystem(false);
    }
  };

  const moveSystem = (from: number, to: number) => {
    if (to < 0 || to >= visuals.systemImages.length) return;
    const next = [...visuals.systemImages];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    actions.patchHomeVisuals({ systemImages: next });
  };

  const updateSystemAlt = (index: number, alt: string) => {
    actions.patchHomeVisuals({
      systemImages: visuals.systemImages.map((g, j) => (j === index ? { ...g, alt } : g)),
    });
  };

  const addSystemByPath = (e: FormEvent) => {
    e.preventDefault();
    const src = systemPath.trim();
    if (!src) return;
    actions.patchHomeVisuals({
      systemImages: [...visuals.systemImages, { src, alt: systemAlt.trim() || "Схема игровой комнаты" }],
    });
    setSystemPath("");
    setSystemAlt("");
  };

  return (
    <div className="max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-black uppercase">Картинки главной</h1>
        <button
          onClick={() => confirm("Вернуть стандартные картинки главной?") && actions.resetHomeVisuals()}
          className="rounded-lg border border-white/10 px-4 py-2.5 text-xs text-zinc-300 hover:border-neon hover:text-neon"
        >
          Сбросить к стандартным
        </button>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-zinc-500">
        Первая картинка — широкое фото под шапкой на главной. Ниже — галерея блока «Всё работает как одна система»:
        первое фото используется в интерактивной комнате, остальные доступны как дополнительные визуализации.
      </p>
      {error && <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-300">{error}</div>}

      <div className="card mt-5 p-4 md:p-5">
        <h2 className="font-display text-base font-extrabold uppercase">Главная картинка под шапкой</h2>
        <div className="mt-3 aspect-[16/7] overflow-hidden rounded-lg border border-line bg-black">
          <img
            src={visuals.heroImage}
            alt={visuals.heroAlt}
            className="h-full w-full object-cover"
            style={{ objectPosition: visuals.heroPosition }}
            onError={(e) => { e.currentTarget.style.display = "none"; }}
          />
        </div>
        <div className="mt-3 grid gap-3 md:grid-cols-[1fr_220px]">
          <Field label="Путь к файлу">
            <input
              className="input"
              defaultValue={visuals.heroImage}
              key={`hero-${visuals.heroImage}`}
              placeholder={assetUrl("/images/hero.jpg")}
              onBlur={(e) => {
                const v = e.target.value.trim();
                if (v && v !== visuals.heroImage) actions.patchHomeVisuals({ heroImage: v });
              }}
            />
          </Field>
          <Field label="Положение кадра">
            <select
              className="input"
              value={HERO_POSITIONS.some((p) => p.value === visuals.heroPosition) ? visuals.heroPosition : "custom"}
              onChange={(e) => {
                if (e.target.value !== "custom") actions.patchHomeVisuals({ heroPosition: e.target.value });
              }}
            >
              {HERO_POSITIONS.map((p) => (
                <option key={p.value} value={p.value}>{p.label}</option>
              ))}
              {!HERO_POSITIONS.some((p) => p.value === visuals.heroPosition) && (
                <option value="custom">Своё: {visuals.heroPosition}</option>
              )}
            </select>
          </Field>
        </div>
        <div className="mt-3 grid gap-3 md:grid-cols-[1fr_220px]">
          <Field label="Подпись (alt)">
            <input
              className="input"
              defaultValue={visuals.heroAlt}
              key={`alt-${visuals.heroAlt}`}
              onBlur={(e) => actions.patchHomeVisuals({ heroAlt: e.target.value })}
            />
          </Field>
          <Field label="Своё положение (например 65% center)">
            <input
              className="input"
              defaultValue={visuals.heroPosition}
              key={`pos-${visuals.heroPosition}`}
              onBlur={(e) => {
                const v = e.target.value.trim();
                if (v) actions.patchHomeVisuals({ heroPosition: v });
              }}
            />
          </Field>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <label className="btn-neon flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2.5 text-xs">
            <ImagePlus size={14} /> {busyHero ? "Загрузка…" : "Загрузить с компьютера"}
            <input type="file" accept="image/*" hidden onChange={(e) => uploadHero(e.target.files?.[0])} />
          </label>
          <span className="self-center text-[11px] text-zinc-500">Рекомендуется широкое фото 1920×1080 или больше.</span>
        </div>
      </div>

      <div className="card mt-5 p-4 md:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-base font-extrabold uppercase">
            Блок «Всё работает как одна система» <span className="text-neon">· {visuals.systemImages.length} фото</span>
          </h2>
          <label className="btn-outline flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2.5 text-xs">
            <ImagePlus size={14} /> {busySystem ? "Загрузка…" : "Добавить фото"}
            <input type="file" accept="image/*" multiple hidden onChange={(e) => uploadSystem(e.target.files)} />
          </label>
        </div>

        <div className="mt-4 space-y-3">
          {visuals.systemImages.map((image, i) => (
            <div key={`${image.src.slice(0, 24)}-${i}`} className="flex flex-col gap-3 rounded-lg border border-line p-3 sm:flex-row sm:items-center">
              <div className="relative h-20 w-32 shrink-0 overflow-hidden rounded-md border border-line bg-black">
                <img
                  src={image.src}
                  alt=""
                  className="h-full w-full object-cover"
                  onError={(e) => { e.currentTarget.style.display = "none"; }}
                />
                {i === 0 && (
                  <span className="absolute left-1 top-1 rounded bg-neon px-1.5 py-0.5 text-[9px] font-bold uppercase text-black">Главное</span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <Field label="Подпись">
                  <input
                    className="input"
                    defaultValue={image.alt}
                    key={`${image.src.slice(0, 24)}-${image.alt}`}
                    onBlur={(e) => updateSystemAlt(i, e.target.value)}
                  />
                </Field>
                <p className="mt-1 truncate text-[10px] text-zinc-600" title={image.src}>
                  {image.src.startsWith("data:") ? "Загружено с компьютера" : image.src}
                </p>
              </div>
              <div className="flex items-center gap-1 text-zinc-400">
                <IconBtn title="Вверх" onClick={() => moveSystem(i, i - 1)}>
                  <ArrowUp size={15} className={i === 0 ? "opacity-20" : ""} />
                </IconBtn>
                <IconBtn title="Вниз" onClick={() => moveSystem(i, i + 1)}>
                  <ArrowDown size={15} className={i === visuals.systemImages.length - 1 ? "opacity-20" : ""} />
                </IconBtn>
                <IconBtn
                  title="Удалить"
                  danger
                  onClick={() => confirm("Удалить это фото из блока?") && actions.patchHomeVisuals({ systemImages: visuals.systemImages.filter((_, j) => j !== i) })}
                >
                  <Trash2 size={15} />
                </IconBtn>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={addSystemByPath} className="mt-4 flex flex-col gap-2 rounded-lg border border-dashed border-white/10 p-3 sm:flex-row">
          <input className="input flex-[2]" placeholder="Путь к файлу, например /images/system-iso.jpg" value={systemPath} onChange={(e) => setSystemPath(e.target.value)} />
          <input className="input flex-1" placeholder="Подпись" value={systemAlt} onChange={(e) => setSystemAlt(e.target.value)} />
          <button className="btn-outline flex shrink-0 items-center gap-2 rounded-lg px-4 py-2.5 text-xs">
            <Plus size={14} /> По пути
          </button>
        </form>
        <p className="mt-2 text-[11px] leading-relaxed text-zinc-500">
          Первое фото в списке используется в интерактивной схеме с семью зонами света. Остальные показываются маленькими карточками под ней и
          открываются на весь экран.
        </p>
      </div>
    </div>
  );
}

/* ==================== СОТРУДНИКИ ==================== */

type StaffDraft = Employee & { newPassword: string; newRecoveryCode: string };

function StaffPanel() {
  const db = useDB();
  const employees = db.employees ?? [];
  const [editing, setEditing] = useState<StaffDraft | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const blank = (): StaffDraft => ({
    id: uid(),
    name: "",
    login: "",
    role: "manager",
    passwordHash: "",
    recoveryCodeHash: "",
    phone: "",
    email: "",
    active: true,
    createdAt: new Date().toISOString(),
    newPassword: generatePassword(14),
    newRecoveryCode: generateRecoveryCode(),
  });

  const openEdit = (emp: Employee): StaffDraft => ({ ...emp, newPassword: "", newRecoveryCode: "" });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setError("");
    if (!editing.name.trim() || !editing.login.trim()) return setError("Укажите имя и логин сотрудника.");
    const isNew = !employees.some((x) => x.id === editing.id);
    const newPassword = editing.newPassword.trim();
    const newRecoveryCode = editing.newRecoveryCode.trim();
    if ((isNew || newPassword) && newPassword.length < 8) return setError("Пароль должен содержать не менее 8 символов.");
    if (isNew && !newRecoveryCode) return setError("Укажите контрольный код восстановления.");
    const next: Employee = {
      id: editing.id,
      name: editing.name.trim(),
      login: editing.login.trim().toLowerCase(),
      role: editing.role,
      passwordHash: newPassword ? hashSecret(newPassword) : editing.passwordHash,
      recoveryCodeHash: newRecoveryCode ? hashSecret(newRecoveryCode) : editing.recoveryCodeHash,
      phone: editing.phone,
      email: editing.email,
      active: editing.active,
      createdAt: editing.createdAt,
    };
    if (!next.passwordHash) return setError("Укажите пароль сотрудника.");
    try {
      actions.saveEmployee(next);
      const secrets: string[] = [];
      if (newPassword) secrets.push(`пароль: ${newPassword}`);
      if (newRecoveryCode) secrets.push(`контрольный код: ${newRecoveryCode}`);
      setNotice(
        `Сотрудник «${next.name}» сохранён.${
          secrets.length ? ` Новые данные (показываются один раз, сохраните их): ${secrets.join(", ")}.` : ""
        }`,
      );
      setEditing(null);
      setTimeout(() => setNotice(""), 20000);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось сохранить сотрудника.");
    }
  };

  const restore = (emp: Employee) => {
    const code = window.prompt(`Восстановление доступа «${emp.name}».\nВведите контрольный код:`, "");
    if (code === null) return;
    if (!emp.recoveryCodeHash || hashSecret(code.trim()) !== emp.recoveryCodeHash) {
      setError("Контрольный код не совпадает. Доступ не восстановлен.");
      setTimeout(() => setError(""), 3500);
      return;
    }
    const fresh = generatePassword(14);
    actions.resetEmployeePassword(emp.id, fresh);
    setNotice(`Пароль сотрудника «${emp.name}» сброшен: ${fresh} (показывается один раз, сохраните его)`);
    setTimeout(() => setNotice(""), 20000);
  };

  return (
    <div className="max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-black uppercase">Сотрудники и доступ</h1>
        <button onClick={() => setEditing(blank())} className="btn-neon flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs">
          <Plus size={14} /> Добавить сотрудника
        </button>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-zinc-500">
        Пароли и контрольные коды хранятся только в виде SHA-256 хешей и не показываются повторно — сохраните их сразу
        после создания или смены. Контрольный код нужен, чтобы восстановить пароль, если сотрудник его забыл.
        В рабочей версии авторизация должна проверяться на сервере.
      </p>

      {notice && <div className="mt-4 rounded-lg border border-neon/40 bg-neon/10 px-4 py-3 text-xs text-neon">{notice}</div>}
      {error && <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-300">{error}</div>}

      <div className="mt-5 space-y-3">
        {employees.map((emp) => (
          <div key={emp.id} className={`card p-4 ${emp.active ? "" : "opacity-55"}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-neon/40 bg-neon/10 text-neon">
                  <Users size={18} />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold">{emp.name}</div>
                  <div className="text-[11px] text-zinc-500">@{emp.login} · {emp.role === "admin" ? "Администратор" : emp.role === "manager" ? "Менеджер" : "Монтажник"} · {emp.active ? "доступ открыт" : "доступ закрыт"}</div>
                  {emp.email && <div className="text-[11px] text-zinc-500">{emp.email}{emp.phone ? ` · ${emp.phone}` : ""}</div>}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1 text-zinc-400">
                <IconBtn title="Изменить" onClick={() => setEditing(openEdit(emp))}><Pencil size={16} /></IconBtn>
                <IconBtn
                  title={emp.active ? "Закрыть доступ" : "Открыть доступ"}
                  onClick={() => {
                    try {
                      actions.saveEmployee({ ...emp, active: !emp.active });
                      setError("");
                    } catch (reason) {
                      setError(reason instanceof Error ? reason.message : "Не удалось изменить доступ сотрудника.");
                      setTimeout(() => setError(""), 3500);
                    }
                  }}
                >
                  {emp.active ? <EyeOff size={16} /> : <Eye size={16} />}
                </IconBtn>
                <IconBtn title="Восстановить пароль" onClick={() => restore(emp)}><KeyRound size={16} /></IconBtn>
                <IconBtn
                  title="Удалить"
                  danger
                  onClick={() => {
                    try {
                      if (confirm(`Удалить сотрудника «${emp.name}»?`)) actions.deleteEmployee(emp.id);
                    } catch (reason) {
                      setError(reason instanceof Error ? reason.message : "Не удалось удалить сотрудника.");
                      setTimeout(() => setError(""), 3500);
                    }
                  }}
                >
                  <Trash2 size={16} />
                </IconBtn>
              </div>
            </div>
            <div className="mt-3 text-[11px] text-zinc-500">
              Логин: <b className="text-zinc-300">{emp.login}</b> · создан: {new Date(emp.createdAt).toLocaleDateString("ru-RU")} · пароль хранится в виде хеша
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <form onSubmit={submit} className="card mt-5 space-y-4 border-neon/40 p-5">
          <h2 className="font-display text-lg font-extrabold uppercase">
            {employees.some((x) => x.id === editing.id) ? "Изменить сотрудника" : "Новый сотрудник"}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Имя">
              <input className="input" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
            </Field>
            <Field label="Логин">
              <input
                className="input"
                value={editing.login}
                onChange={(e) => setEditing({ ...editing, login: e.target.value.toLowerCase().replace(/\s+/g, "-") })}
              />
            </Field>
            <Field label={employees.some((x) => x.id === editing.id) ? "Новый пароль (пусто — не менять)" : "Пароль"}>
              <input
                className="input"
                autoComplete="new-password"
                placeholder="Минимум 8 символов"
                value={editing.newPassword}
                onChange={(e) => setEditing({ ...editing, newPassword: e.target.value })}
              />
            </Field>
            <Field label={employees.some((x) => x.id === editing.id) ? "Новый контрольный код (пусто — не менять)" : "Контрольный код восстановления"}>
              <input
                className="input"
                placeholder="GSETUP-0000-0000"
                value={editing.newRecoveryCode}
                onChange={(e) => setEditing({ ...editing, newRecoveryCode: e.target.value })}
              />
            </Field>
            <Field label="Роль">
              <select className="input" value={editing.role} onChange={(e) => setEditing({ ...editing, role: e.target.value as Employee["role"] })}>
                <option value="admin">Администратор</option>
                <option value="manager">Менеджер</option>
                <option value="installer">Монтажник</option>
              </select>
            </Field>
            <Field label="Телефон">
              <input className="input" value={editing.phone} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} />
            </Field>
            <Field label="E-mail" className="sm:col-span-2">
              <input className="input" type="email" value={editing.email} onChange={(e) => setEditing({ ...editing, email: e.target.value })} />
            </Field>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[#91EF4D]"
              checked={editing.active}
              onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
            />
            Доступ в админку открыт
          </label>
          {error && <p className="text-xs text-red-400">{error}</p>}
          <div className="flex flex-wrap justify-end gap-3">
            <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-white/10 px-5 py-2.5 text-xs text-zinc-300">
              Отмена
            </button>
            <button type="button" onClick={() => setEditing({ ...editing, newPassword: generatePassword(14) })} className="btn-outline rounded-lg px-5 py-2.5 text-xs">
              Сгенерировать пароль
            </button>
            <button type="button" onClick={() => setEditing({ ...editing, newRecoveryCode: generateRecoveryCode() })} className="btn-outline rounded-lg px-5 py-2.5 text-xs">
              Сгенерировать код
            </button>
            <button className="btn-neon rounded-lg px-6 py-2.5 text-xs">Сохранить</button>
          </div>
        </form>
      )}

      <div className="card mt-5 p-4 text-[11px] leading-relaxed text-zinc-500">
        <b className="text-yellow-300">Важно.</b> Сейчас данные и хеши паролей хранятся локально в браузере — это удобно для
        настройки сайта, но небезопасно для рабочего режима: клиентскую админку можно обойти без пароля. Перед запуском
        подключите серверную авторизацию и базу данных.
      </div>
    </div>
  );
}

/* ==================== ЗАЯВКИ ==================== */

function Leads() {
  const db = useDB();
  const labels = { new: "Новая", work: "В работе", done: "Завершена" } as const;
  return (
    <div>
      <h1 className="font-display text-2xl font-black uppercase">Заявки</h1>
      {!db.leads.length && <div className="card mt-5 p-10 text-center text-zinc-500">Заявок пока нет</div>}
      <div className="mt-5 space-y-3">
        {db.leads.map((l) => (
          <div key={l.id} className="card p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="font-bold">{l.name}</div>
                <div className="text-sm text-neon">{l.contact}</div>
                {l.location && <div className="mt-1 text-xs text-zinc-300">Город объекта: {formatLocation(l.location)}</div>}
                {l.requestKind && l.requestKind !== "general" && <div className="mt-1 text-[10px] uppercase tracking-wider text-zinc-500">{l.requestKind === "design" ? "Проектирование" : l.requestKind === "mounting" ? "Монтаж оборудования" : "Предварительная оценка"}</div>}
                <div className="text-[11px] text-zinc-500">{new Date(l.date).toLocaleString("ru-RU")}</div>
              </div>
              <div className="flex items-center gap-2">
                <select
                  className="input !w-auto !py-1.5"
                  value={l.status}
                  onChange={(e) => actions.setLeadStatus(l.id, e.target.value as keyof typeof labels)}
                >
                  {Object.entries(labels).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
                <IconBtn title="Удалить" danger onClick={() => confirm("Удалить заявку?") && actions.deleteLead(l.id)}>
                  <Trash2 size={15} />
                </IconBtn>
              </div>
            </div>
            {l.estimate && <p className="mt-3 text-xs font-semibold text-neon">Предварительная оценка: {formatMoney(l.estimate.totals.knownTotal)}{l.estimate.totals.requiresQuote ? " + позиции по запросу" : ""}</p>}
            {l.comment && <p className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-zinc-300">{l.comment}</p>}
            {l.items.length > 0 && (
              <ul className="mt-3 list-inside list-disc text-sm text-zinc-400">
                {l.items.map((i) => (
                  <li key={i.id}>{i.quantity ? `${i.quantity} × ` : ""}{i.name}</li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ==================== ОБЩИЕ КОМПОНЕНТЫ ==================== */

function SaveBar({ hint }: { hint?: string }) {
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const save = () => {
    setState("saving");
    try {
      actions.persistNow();
      setState("saved");
      setTimeout(() => setState("idle"), 2600);
    } catch {
      setState("error");
      setTimeout(() => setState("idle"), 3600);
    }
  };
  return (
    <div className="sticky bottom-3 z-20 mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-[#0a1214]/95 px-4 py-3 shadow-2xl backdrop-blur">
      <p className="text-xs text-zinc-500">
        {state === "saved" ? (
          <span className="text-neon">✓ Изменения сохранены</span>
        ) : state === "error" ? (
          <span className="text-red-400">Не удалось сохранить изменения</span>
        ) : (
          hint || "Изменения применяются после сохранения."
        )}
      </p>
      <button type="button" onClick={save} disabled={state === "saving"} className="btn-neon flex items-center gap-2 rounded-lg px-5 py-2.5 text-xs disabled:opacity-60">
        <Save size={14} /> {state === "saving" ? "Сохранение…" : state === "saved" ? "Сохранено!" : "Сохранить изменения"}
      </button>
    </div>
  );
}

const IconBtn = ({
  children,
  onClick,
  title,
  danger,
}: {
  children: ReactNode;
  onClick: () => void;
  title: string;
  danger?: boolean;
}) => (
  <button title={title} onClick={onClick} className={`rounded-md p-2 hover:bg-white/10 ${danger ? "hover:text-red-400" : "hover:text-neon"}`}>
    {children}
  </button>
);

const Field = ({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) => (
  <label className={`block ${className}`}>
    <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-zinc-500">{label}</span>
    {children}
  </label>
);

export { fmtPrice };
