import { useSyncExternalStore } from "react";
import { CONFIG } from "./config";
import { PROJECTS as SEED_PROJECTS } from "./data/projects";
import type { GalleryImage } from "./components/ImageViewer";
import type { EstimateSnapshot } from "./utils/estimate";
import type { Location } from "./data/locations";
import { getSelectedLocation } from "./locationStore";
import { assetUrl } from "./utils/assets";
import { hashSecret } from "./utils/security";
import { normalizeBrandCarousel, type BrandCarouselSettings } from "./data/brands";
import { normalizeHomeBlocks, type HomeBlock } from "./data/homeBlocks";
import { normalizeSystemBlock, type SystemBlockSettings } from "./data/systemExperience";
import { CATALOG_UPDATE_ID, EXTRA_CATEGORIES, EXTRA_PRODUCTS, extendCatalog } from "./data/catalogExpansion";
import {
  SEED_DESIGN,
  SEED_EMPLOYEES,
  SEED_HOME_VISUALS,
  SEED_MOUNT,
  SEED_NAV,
  SEED_SOLUTIONS,
  SEED_STATS,
  normalizeEmployees,
  normalizeFooter,
  type DesignPage,
  type Employee,
  type EmployeeRole,
  type HomeVisuals,
  type FooterSettings,
  type MountItem,
  type NavItem,
  type Solution,
  type Stat,
} from "./data/siteContent";

export type { Employee, EmployeeRole };

export type { GalleryImage } from "./components/ImageViewer";

export interface Spec {
  k: string;
  v: string;
}
export interface Product {
  id: string;
  name: string;
  sku: string;
  brand: string;
  categoryId: string;
  type: string;
  length: string; // "10 м"
  matter: boolean;
  chroma: boolean;
  price: number;
  inStock: boolean;
  hidden: boolean;
  images: string[];
  short: string;
  description: string;
  specs: Spec[];
  compat: string[];
  tags: string[];
  manufacturerUrl: string;
  seoTitle: string;
  seoDesc: string;
  mountingServiceId?: string;
}
export interface Category {
  id: string;
  name: string;
  emoji: string;
  order: number;
}
export interface Lead {
  id: string;
  date: string;
  name: string;
  contact: string;
  comment: string;
  items: { id: string; name: string; quantity?: number }[];
  status: "new" | "work" | "done";
  estimate?: EstimateSnapshot;
  location?: Location;
  requestKind?: "general" | "mounting" | "design" | "estimate";
}
export interface Project {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  coverPosition: string;
  summary: string;
  task: string;
  solutions: string[];
  result: string;
  gallery: GalleryImage[];
  hidden: boolean;
  order: number;
}
export type { FooterSettings, FooterSocial, FooterIcon } from "./data/siteContent";
interface DB {
  products: Product[];
  categories: Category[];
  leads: Lead[];
  projects: Project[];
  solutions: Solution[];
  stats: Stat[];
  mount: MountItem[];
  design: DesignPage;
  nav: NavItem[];
  homeVisuals: HomeVisuals;
  employees: Employee[];
  brandCarousel: BrandCarouselSettings;
  homeBlocks: HomeBlock[];
  systemBlock: SystemBlockSettings;
  footer: FooterSettings;
  adminMenuOrder?: string[];
  catalogUpdates?: string[];
}

const DB_KEY = "gsetup-db-v2";
const SEL_KEY = "gsetup-selection-v1";

const cats: Category[] = [
  { id: "govee", name: "Govee", emoji: "💡", order: 1 },
  { id: "yeelight", name: "Yeelight", emoji: "🌈", order: 2 },
  { id: "pc", name: "Gaming PC", emoji: "🖥", order: 3 },
  { id: "monitors", name: "Мониторы", emoji: "🖥", order: 4 },
  { id: "keyboards", name: "Клавиатуры", emoji: "⌨️", order: 5 },
  { id: "mice", name: "Мыши", emoji: "🖱", order: 6 },
  { id: "headsets", name: "Гарнитуры", emoji: "🎧", order: 7 },
  { id: "chairs", name: "Игровые кресла", emoji: "🪑", order: 8 },
  { id: "desks", name: "Столы", emoji: "💻", order: 9 },
  { id: "lighting", name: "Освещение", emoji: "🔆", order: 10 },
  { id: "smart", name: "Smart Home", emoji: "🏠", order: 11 },
  { id: "tv", name: "TV / Multimedia", emoji: "📺", order: 12 },
  { id: "cables", name: "Электрика / кабель / аксессуары", emoji: "🔌", order: 13 },
  ...EXTRA_CATEGORIES,
];

const base = {
  images: [] as string[],
  hidden: false,
  inStock: true,
  matter: false,
  chroma: false,
  length: "",
  type: "",
  manufacturerUrl: "",
  seoTitle: "",
  seoDesc: "",
  tags: [] as string[],
  compat: [] as string[],
  specs: [] as Spec[],
  description: "",
  short: "",
};
const mk = (p: Partial<Product> & Pick<Product, "id" | "name" | "sku" | "brand" | "categoryId" | "price">): Product => ({
  ...base,
  ...p,
});

const seedProducts: Product[] = [
  mk({
    id: "p1",
    name: "Govee Strip Light 2 Pro",
    sku: "H61F53D1",
    brand: "Govee",
    categoryId: "govee",
    type: "LED Strip",
    length: "10 м",
    matter: true,
    chroma: true,
    price: 11900,
    short: "RGBIC-лента 10 м с поддержкой Matter",
    description:
      "Умная RGBIC-лента Govee нового поколения. Несколько цветов одновременно на одной ленте, плавные эффекты, синхронизация с музыкой и играми. Поддержка Matter позволяет подключить ленту в Apple Home, Google Home, Алису и Alexa.",
    specs: [
      { k: "Длина", v: "10 м" },
      { k: "Тип подсветки", v: "RGBIC" },
      { k: "Питание", v: "24 В" },
      { k: "Управление", v: "Wi-Fi, Bluetooth, приложение Govee Home" },
    ],
    compat: ["Alexa", "Google", "Yandex", "Razer Chroma", "Matter"],
    tags: ["RGBIC", "Matter", "10 м"],
  }),
  mk({
    id: "p2",
    name: "Govee Neon Rope Light 2",
    sku: "H61D5",
    brand: "Govee",
    categoryId: "govee",
    type: "Neon Rope",
    length: "5 м",
    matter: true,
    price: 9900,
    short: "Гибкий неоновый шнур RGBIC для акцентной подсветки",
    compat: ["Alexa", "Google", "Yandex"],
    specs: [
      { k: "Длина", v: "5 м" },
      { k: "Тип", v: "Neon Rope RGBIC" },
    ],
    tags: ["neon", "RGBIC"],
  }),
  mk({
    id: "p3",
    name: "Govee DreamView G1 Pro",
    sku: "H604C",
    brand: "Govee",
    categoryId: "govee",
    type: "TV Backlight",
    length: "3 м",
    chroma: true,
    matter: true,
    price: 14500,
    short: "Подсветка для ТВ 55–65″ с камерой и Razer Chroma",
    compat: ["Alexa", "Google", "Razer Chroma"],
    specs: [
      { k: "Диагональ ТВ", v: "55–65″" },
      { k: "Камера", v: "1080p, авто-синхронизация" },
    ],
    tags: ["TV", "Ambilight"],
  }),
  mk({
    id: "p4",
    name: "Govee Glide Hexa Light Panels",
    sku: "H6063",
    brand: "Govee",
    categoryId: "govee",
    type: "Panels",
    length: "",
    price: 8700,
    short: "Набор шестигранных RGBIC-панелей (10 шт.)",
    compat: ["Alexa", "Google"],
    tags: ["панели"],
  }),
  mk({
    id: "p5",
    name: "Govee Strip Light M1",
    sku: "H61E1",
    brand: "Govee",
    categoryId: "govee",
    type: "LED Strip",
    length: "3 м",
    matter: true,
    price: 6400,
    inStock: false,
    short: "Компактная Matter-лента 3 м",
    compat: ["Alexa", "Google", "Yandex"],
    tags: ["Matter"],
  }),
  mk({
    id: "p6",
    name: "Yeelight Cube Smart Lamp",
    sku: "YLFW-01",
    brand: "Yeelight",
    categoryId: "yeelight",
    type: "Lamp",
    price: 5200,
    short: "Модульная умная лампа-куб с RGB",
    compat: ["Google", "Yandex"],
    tags: ["lamp"],
  }),
  mk({
    id: "p7",
    name: "Yeelight LED Lightstrip Pro",
    sku: "YLDD005",
    brand: "Yeelight",
    categoryId: "yeelight",
    type: "LED Strip",
    length: "2 м",
    price: 4300,
    short: "Умная RGB-лента 2 м с управлением из приложения",
    compat: ["Alexa", "Google", "Yandex"],
    tags: ["RGB"],
  }),
  mk({
    id: "p8",
    name: "GSETUP Gaming PC · RTX 4070 Super",
    sku: "GS-PC-4070S",
    brand: "GSETUP",
    categoryId: "pc",
    type: "Gaming PC",
    price: 169000,
    short: "Сборка под игры в 2K/4K, с RGB-подсветкой",
    specs: [
      { k: "Процессор", v: "Ryzen 7 7800X3D" },
      { k: "Видеокарта", v: "RTX 4070 Super 12 ГБ" },
      { k: "ОЗУ", v: "32 ГБ DDR5" },
      { k: "SSD", v: "2 ТБ NVMe" },
    ],
    chroma: true,
    tags: ["сборка", "RTX"],
  }),
  mk({
    id: "p9",
    name: "Монитор 34″ UltraWide QD-OLED 175 Гц",
    sku: "MON-34-OLED",
    brand: "Samsung",
    categoryId: "monitors",
    type: "Монитор",
    price: 79900,
    short: "Изогнутый ультраширокий игровой монитор",
    specs: [
      { k: "Диагональ", v: "34″" },
      { k: "Матрица", v: "QD-OLED" },
      { k: "Частота", v: "175 Гц" },
    ],
    tags: ["OLED", "UltraWide"],
  }),
  mk({
    id: "p10",
    name: "Razer BlackWidow V4 Pro",
    sku: "RZ03-04680",
    brand: "Razer",
    categoryId: "keyboards",
    type: "Клавиатура",
    price: 21900,
    chroma: true,
    short: "Механическая клавиатура с Razer Chroma RGB",
    compat: ["Razer Chroma"],
    tags: ["механика"],
  }),
  mk({
    id: "p11",
    name: "Razer Viper V3 Pro",
    sku: "RZ01-0512",
    brand: "Razer",
    categoryId: "mice",
    type: "Мышь",
    price: 18900,
    chroma: true,
    short: "Сверхлёгкая беспроводная киберспортивная мышь",
    compat: ["Razer Chroma"],
    tags: ["wireless"],
  }),
  mk({
    id: "p12",
    name: "Razer Kraken V4",
    sku: "RZ04-0486",
    brand: "Razer",
    categoryId: "headsets",
    type: "Гарнитура",
    price: 14900,
    chroma: true,
    inStock: false,
    short: "Игровая гарнитура с Chroma RGB и объёмным звуком",
    compat: ["Razer Chroma"],
    tags: ["гарнитура"],
  }),
  mk({
    id: "p13",
    name: "Razer Iskur V2",
    sku: "RZ38-0495",
    brand: "Razer",
    categoryId: "chairs",
    type: "Кресло",
    price: 54900,
    short: "Эргономичное игровое кресло с поддержкой поясницы",
    compat: ["Razer Chroma"],
    tags: ["эргономика"],
  }),
  mk({
    id: "p14",
    name: "Умная розетка Aqara Smart Plug",
    sku: "SP-EUC01",
    brand: "Aqara",
    categoryId: "smart",
    type: "Розетка",
    matter: true,
    price: 2400,
    short: "Zigbee/Matter розетка с измерением мощности",
    compat: ["Alexa", "Google", "Yandex"],
    tags: ["розетка"],
  }),
  mk({
    id: "p15",
    name: "Яндекс Станция Макс с Zigbee",
    sku: "YNDX-00053",
    brand: "Яндекс",
    categoryId: "smart",
    type: "Колонка",
    price: 34990,
    short: "Умная колонка — центр управления домом с Алисой",
    compat: ["Yandex"],
    tags: ["Алиса"],
  }),
  ...EXTRA_PRODUCTS,
];

const seedProjects: Project[] = SEED_PROJECTS.map((project, index) => ({
  ...project,
  id: `proj-${project.slug}`,
  hidden: false,
  order: index + 1,
}));

/** Normalize legacy/local image paths saved before the Vite base-path fix.
 * Values such as /images/foo.jpg become ./images/foo.jpg, while data/blob/http URLs remain unchanged.
 */
function normalizeStoredAssetPaths<T>(value: T): T {
  if (typeof value === "string") {
    if (/^\/images\//i.test(value)) return assetUrl(value) as T;
    if (/^images\//i.test(value)) return assetUrl(`/${value}`) as T;
    return value;
  }
  if (Array.isArray(value)) return value.map((item) => normalizeStoredAssetPaths(item)) as T;
  if (value && typeof value === "object") {
    const output: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      output[key] = normalizeStoredAssetPaths(item);
    }
    return output as T;
  }
  return value;
}

function loadDB(): DB {
  let snapshot: DB = {
    products: seedProducts,
    categories: cats,
    leads: [],
    projects: seedProjects,
    solutions: SEED_SOLUTIONS,
    stats: SEED_STATS,
    mount: SEED_MOUNT,
    design: SEED_DESIGN,
    nav: SEED_NAV,
    homeVisuals: SEED_HOME_VISUALS,
    employees: SEED_EMPLOYEES,
    brandCarousel: normalizeBrandCarousel(undefined),
    homeBlocks: normalizeHomeBlocks(undefined),
    systemBlock: normalizeSystemBlock(undefined),
    footer: normalizeFooter(undefined),
  };
  let loadedLegacy = false;
  try {
    const current = localStorage.getItem(DB_KEY);
    const raw = current || localStorage.getItem("gsetup-db-v1");
    loadedLegacy = !current && !!raw;
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DB>;
      const normalizedEmployees = normalizeEmployees(parsed.employees);
      // Если в localStorage остались старые открытые пароли/коды, сохраняем миграцию в хеши.
      if (JSON.stringify(normalizedEmployees) !== JSON.stringify(parsed.employees)) loadedLegacy = true;
      snapshot = {
        products: Array.isArray(parsed.products) ? parsed.products : seedProducts,
        categories: Array.isArray(parsed.categories) ? parsed.categories : cats,
        leads: Array.isArray(parsed.leads) ? parsed.leads : [],
        projects: Array.isArray(parsed.projects) ? parsed.projects : seedProjects,
        solutions: Array.isArray(parsed.solutions) && parsed.solutions.length ? parsed.solutions : SEED_SOLUTIONS,
        stats: Array.isArray(parsed.stats) && parsed.stats.length ? parsed.stats : SEED_STATS,
        mount: Array.isArray(parsed.mount) && parsed.mount.length ? parsed.mount : SEED_MOUNT,
        design: parsed.design && Array.isArray(parsed.design.tiers) && parsed.design.tiers.length ? { ...SEED_DESIGN, ...parsed.design } : SEED_DESIGN,
        nav: Array.isArray(parsed.nav) && parsed.nav.length ? parsed.nav : SEED_NAV,
        homeVisuals:
          parsed.homeVisuals && typeof parsed.homeVisuals.heroImage === "string" && parsed.homeVisuals.heroImage
            ? {
                heroImage: parsed.homeVisuals.heroImage,
                heroAlt: typeof parsed.homeVisuals.heroAlt === "string" ? parsed.homeVisuals.heroAlt : SEED_HOME_VISUALS.heroAlt,
                heroPosition:
                  typeof parsed.homeVisuals.heroPosition === "string" && parsed.homeVisuals.heroPosition
                    ? parsed.homeVisuals.heroPosition
                    : SEED_HOME_VISUALS.heroPosition,
                systemImages: Array.isArray(parsed.homeVisuals.systemImages) && parsed.homeVisuals.systemImages.length
                  ? parsed.homeVisuals.systemImages.filter((g) => g && typeof g.src === "string" && g.src)
                  : SEED_HOME_VISUALS.systemImages,
              }
            : SEED_HOME_VISUALS,
        employees: normalizedEmployees,
        brandCarousel: normalizeBrandCarousel(parsed.brandCarousel),
        homeBlocks: normalizeHomeBlocks(parsed.homeBlocks),
        systemBlock: normalizeSystemBlock(parsed.systemBlock),
        footer: normalizeFooter(parsed.footer),
        adminMenuOrder: Array.isArray(parsed.adminMenuOrder) ? parsed.adminMenuOrder.filter((key): key is string => typeof key === "string") : [],
        catalogUpdates: Array.isArray(parsed.catalogUpdates) ? parsed.catalogUpdates : [],
      };
    }
  } catch {
    /* ignore */
  }
  snapshot = normalizeStoredAssetPaths(snapshot);
  const updated = extendCatalog(snapshot);
  if (updated !== snapshot || loadedLegacy) {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(updated));
    } catch {
      // Keep the existing storage untouched if browser storage is unavailable or full.
    }
  }
  return updated;
}

let db: DB = loadDB();
let selection: string[] = (() => {
  try {
    return JSON.parse(localStorage.getItem(SEL_KEY) || "[]");
  } catch {
    return [];
  }
})();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

function persist() {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    alert("Не хватает места в браузере для сохранения изображений. Удалите лишние фото или уменьшите их.");
  }
  db = { ...db };
  emit();
}

function commitContent(patch: Partial<DB>) {
  const next = { ...db, ...patch };
  try { localStorage.setItem(DB_KEY, JSON.stringify(next)); }
  catch { throw new Error("Изменения не сохранены. Проверьте доступ к хранилищу браузера или освободите место."); }
  db = next;
  emit();
}

export const useDB = () => useSyncExternalStore(subscribe, () => db);
export const useSelection = () => useSyncExternalStore(subscribe, () => selection);

export const uid = (): string => {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi && typeof cryptoApi.randomUUID === "function") {
    return cryptoApi.randomUUID().replace(/-/g, "").slice(0, 12);
  }
  if (cryptoApi && typeof cryptoApi.getRandomValues === "function") {
    const bytes = new Uint8Array(8);
    cryptoApi.getRandomValues(bytes);
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
};

export const actions = {
  saveProduct(p: Product) {
    const exists = db.products.some((x) => x.id === p.id);
    db.products = exists ? db.products.map((x) => (x.id === p.id ? p : x)) : [p, ...db.products];
    persist();
  },
  patchProduct(id: string, patch: Partial<Product>) {
    db.products = db.products.map((x) => (x.id === id ? { ...x, ...patch } : x));
    persist();
  },
  deleteProduct(id: string) {
    db.products = db.products.filter((x) => x.id !== id);
    selection = selection.filter((s) => s !== id);
    persist();
  },
  saveCategory(c: Category) {
    const exists = db.categories.some((x) => x.id === c.id);
    db.categories = exists ? db.categories.map((x) => (x.id === c.id ? c : x)) : [...db.categories, c];
    db.categories = [...db.categories].sort((a, b) => a.order - b.order);
    persist();
  },
  deleteCategory(id: string) {
    db.categories = db.categories.filter((x) => x.id !== id);
    persist();
  },
  moveCategory(id: string, dir: -1 | 1) {
    const list = [...db.categories].sort((a, b) => a.order - b.order);
    const i = list.findIndex((c) => c.id === id);
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    db.categories = list.map((c, idx) => ({ ...c, order: idx + 1 }));
    persist();
  },
  setLeadStatus(id: string, status: Lead["status"]) {
    db.leads = db.leads.map((l) => (l.id === id ? { ...l, status } : l));
    persist();
  },
  deleteLead(id: string) {
    db.leads = db.leads.filter((l) => l.id !== id);
    persist();
  },
  resetDemo() {
    db = {
      products: seedProducts,
      categories: cats,
      leads: [],
      projects: seedProjects,
      solutions: SEED_SOLUTIONS,
      stats: SEED_STATS,
      mount: SEED_MOUNT,
      design: SEED_DESIGN,
      nav: SEED_NAV,
      homeVisuals: SEED_HOME_VISUALS,
      employees: SEED_EMPLOYEES,
      brandCarousel: normalizeBrandCarousel(undefined),
      homeBlocks: normalizeHomeBlocks(undefined),
      systemBlock: normalizeSystemBlock(undefined),
      footer: normalizeFooter(undefined),
      adminMenuOrder: [],
      catalogUpdates: [CATALOG_UPDATE_ID],
    };
    persist();
  },
  persistNow() {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
    } catch {
      throw new Error("Не удалось сохранить изменения. Возможно, браузер переполнил хранилище.");
    }
    db = { ...db };
    emit();
    return true;
  },
  saveEmployee(item: Employee) {
    const list = db.employees ?? [];
    const loginTaken = list.some((x) => x.login.toLowerCase() === item.login.toLowerCase() && x.id !== item.id);
    if (loginTaken) throw new Error(`Логин «${item.login}» уже используется другим сотрудником.`);
    const existing = list.find((x) => x.id === item.id);
    if (existing?.role === "admin" && existing.active && !(item.role === "admin" && item.active)) {
      const activeAdmins = list.filter((x) => x.role === "admin" && x.active).length;
      if (activeAdmins <= 1) {
        throw new Error("Нельзя закрыть доступ или сменить роль у последнего активного администратора.");
      }
    }
    db.employees = list.some((x) => x.id === item.id)
      ? list.map((x) => (x.id === item.id ? item : x))
      : [...list, item];
    persist();
  },
  deleteEmployee(id: string) {
    const list = db.employees ?? [];
    if (list.filter((x) => x.role === "admin" && x.active).length <= 1 && list.find((x) => x.id === id)?.role === "admin") {
      throw new Error("Нельзя удалить последнего активного администратора.");
    }
    db.employees = list.filter((x) => x.id !== id);
    persist();
  },
  resetEmployeePassword(id: string, newPassword: string) {
    const item = (db.employees ?? []).find((x) => x.id === id);
    if (!item) return false;
    db.employees = (db.employees ?? []).map((x) => (x.id === id ? { ...x, passwordHash: hashSecret(newPassword) } : x));
    persist();
    return true;
  },
  findEmployeeByLogin(login: string) {
    return (db.employees ?? []).find((x) => x.login.toLowerCase() === login.trim().toLowerCase());
  },
  saveSolution(item: Solution) {
    const list = db.solutions ?? [];
    db.solutions = list.some((x) => x.id === item.id)
      ? list.map((x) => (x.id === item.id ? item : x))
      : [...list, { ...item, order: item.order || list.length + 1 }];
    db.solutions = [...db.solutions].sort((a, b) => a.order - b.order);
    persist();
  },
  deleteSolution(id: string) {
    db.solutions = (db.solutions ?? []).filter((x) => x.id !== id);
    persist();
  },
  moveSolution(id: string, dir: -1 | 1) {
    const list = [...(db.solutions ?? [])].sort((a, b) => a.order - b.order);
    const i = list.findIndex((x) => x.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    db.solutions = list.map((x, idx) => ({ ...x, order: idx + 1 }));
    persist();
  },
  saveStat(item: Stat) {
    const list = db.stats ?? [];
    db.stats = list.some((x) => x.id === item.id)
      ? list.map((x) => (x.id === item.id ? item : x))
      : [...list, { ...item, order: item.order || list.length + 1 }];
    db.stats = [...db.stats].sort((a, b) => a.order - b.order);
    persist();
  },
  deleteStat(id: string) {
    db.stats = (db.stats ?? []).filter((x) => x.id !== id);
    persist();
  },
  saveMount(item: MountItem) {
    const list = db.mount ?? [];
    db.mount = list.some((x) => x.id === item.id)
      ? list.map((x) => (x.id === item.id ? item : x))
      : [...list, { ...item, order: item.order || list.length + 1 }];
    db.mount = [...db.mount].sort((a, b) => a.order - b.order);
    persist();
  },
  deleteMount(id: string) {
    db.mount = (db.mount ?? []).filter((x) => x.id !== id);
    persist();
  },
  moveMount(id: string, dir: -1 | 1) {
    const list = [...(db.mount ?? [])].sort((a, b) => a.order - b.order);
    const i = list.findIndex((x) => x.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    db.mount = list.map((x, idx) => ({ ...x, order: idx + 1 }));
    persist();
  },
  patchDesign(patch: Partial<DesignPage>) {
    db.design = { ...(db.design ?? SEED_DESIGN), ...patch };
    persist();
  },
  resetDesign() {
    db.design = SEED_DESIGN;
    persist();
  },
  saveNav(item: NavItem) {
    const list = db.nav ?? [];
    db.nav = list.some((x) => x.id === item.id)
      ? list.map((x) => (x.id === item.id ? item : x))
      : [...list, { ...item, order: item.order || list.length + 1 }];
    db.nav = [...db.nav].sort((a, b) => a.order - b.order);
    persist();
  },
  deleteNav(id: string) {
    db.nav = (db.nav ?? []).filter((x) => x.id !== id);
    persist();
  },
  reorderNav(id: string, toOrder: number) {
    const list = [...(db.nav ?? [])].sort((a, b) => a.order - b.order);
    const from = list.findIndex((item) => item.id === id);
    if (from < 0) return;
    const target = Math.max(0, Math.min(list.length - 1, toOrder));
    const [moved] = list.splice(from, 1);
    list.splice(target, 0, moved);
    db.nav = list.map((item, index) => ({ ...item, order: index + 1 }));
    persist();
  },
  moveNav(id: string, dir: -1 | 1) {
    const list = [...(db.nav ?? [])].sort((a, b) => a.order - b.order);
    const i = list.findIndex((x) => x.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    db.nav = list.map((x, idx) => ({ ...x, order: idx + 1 }));
    persist();
  },
  /** Сохраняет новый порядок меню целиком (drag&drop в админке). */
  saveNavOrder(items: NavItem[]) {
    db.nav = items.map((item, index) => ({ ...item, order: index + 1 }));
    persist();
  },
  resetNav() {
    db.nav = SEED_NAV;
    persist();
  },
  patchHomeVisuals(patch: Partial<HomeVisuals>) {
    db.homeVisuals = { ...(db.homeVisuals ?? SEED_HOME_VISUALS), ...patch };
    persist();
  },
  resetHomeVisuals() {
    db.homeVisuals = SEED_HOME_VISUALS;
    persist();
  },
  saveBrandCarousel(settings: BrandCarouselSettings) {
    commitContent({ brandCarousel: normalizeBrandCarousel(settings) });
  },
  saveHomeBlocks(blocks: HomeBlock[]) {
    commitContent({ homeBlocks: normalizeHomeBlocks(blocks) });
  },
  saveSystemBlock(settings: SystemBlockSettings) {
    commitContent({ systemBlock: normalizeSystemBlock(settings) });
  },
  resetSystemBlock() {
    commitContent({ systemBlock: normalizeSystemBlock(undefined) });
  },
  saveFooter(settings: FooterSettings) {
    commitContent({ footer: normalizeFooter(settings) });
  },
  resetFooter() {
    commitContent({ footer: normalizeFooter(undefined) });
  },
  saveAdminMenuOrder(order: string[]) {
    const validKeys = new Set([
      "dash", "products", "cats", "projects", "solutions", "system", "mount", "design", "nav", "home", "brands", "blocks", "staff", "leads",
    ]);
    db.adminMenuOrder = [...new Set(order.filter((key) => validKeys.has(key)))];
    persist();
  },
  saveProject(project: Project) {
    const list = db.projects ?? [];
    const exists = list.some((item) => item.id === project.id);
    const next = exists
      ? list.map((item) => (item.id === project.id ? project : item))
      : [...list, { ...project, order: project.order || list.length + 1 }];
    db.projects = [...next].sort((a, b) => a.order - b.order);
    persist();
  },
  patchProject(id: string, patch: Partial<Project>) {
    db.projects = (db.projects ?? []).map((item) => (item.id === id ? { ...item, ...patch } : item));
    persist();
  },
  deleteProject(id: string) {
    db.projects = (db.projects ?? []).filter((item) => item.id !== id);
    persist();
  },
  moveProject(id: string, direction: -1 | 1) {
    const list = [...(db.projects ?? [])].sort((a, b) => a.order - b.order);
    const i = list.findIndex((item) => item.id === id);
    const j = i + direction;
    if (i < 0 || j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    db.projects = list.map((item, index) => ({ ...item, order: index + 1 }));
    persist();
  },
  async addLead(data: {
    name: string;
    contact: string;
    comment: string;
    ids: string[];
    estimate?: EstimateSnapshot;
    location?: Location;
    requestKind?: Lead["requestKind"];
  }) {
    const location = { ...(data.location || data.estimate?.location || getSelectedLocation()) };
    const items = data.ids
      .map((id) => db.products.find((p) => p.id === id))
      .filter(Boolean)
      .map((p) => ({
        id: p!.id,
        name: `${p!.name}${p!.sku ? " (" + p!.sku + ")" : ""}`,
        quantity: data.estimate?.equipment.find((item) => item.productId === p!.id)?.quantity,
      }));
    const lead: Lead = {
      id: uid(),
      date: new Date().toISOString(),
      name: data.name,
      contact: data.contact,
      comment: data.comment,
      location,
      requestKind: data.requestKind || (data.estimate ? "estimate" : "general"),
      items,
      status: "new",
      ...(data.estimate ? { estimate: data.estimate } : {}),
    };
    const nextDB = { ...db, leads: [lead, ...db.leads] };
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(nextDB));
    } catch {
      throw new Error("Не удалось сохранить заявку в браузере. Проверьте доступ к хранилищу или освободите место.");
    }
    db = nextDB;
    emit();
    let delivered = false;
    if (CONFIG.leadsEndpoint) {
      try {
        const response = await fetch(CONFIG.leadsEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(lead),
        });
        delivered = response.ok;
      } catch {
        /* ignore */
      }
    }
    return { lead, delivered };
  },
};

export const selectionActions = {
  toggle(id: string) {
    selection = selection.includes(id) ? selection.filter((s) => s !== id) : [...selection, id];
    localStorage.setItem(SEL_KEY, JSON.stringify(selection));
    emit();
  },
  clear() {
    selection = [];
    localStorage.setItem(SEL_KEY, "[]");
    emit();
  },
};

export const fmtPrice = (n: number) => (n ? n.toLocaleString("ru-RU") + " ₽" : "По запросу");

const COMPRESSIBLE_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

/** Сжимает загруженное фото до разумного размера для сайта */
export function compressImage(file: File, maxSide = 1200, quality = 0.82): Promise<string> {
  if (!COMPRESSIBLE_IMAGE_TYPES.includes(file.type)) {
    return Promise.reject(new Error("Выберите изображение JPG, PNG или WebP."));
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return Promise.reject(new Error("Размер изображения не должен превышать 10 МБ."));
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Не удалось прочитать файл."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Не удалось открыть изображение. Файл повреждён или не поддерживается."));
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(img.width * scale));
        c.height = Math.max(1, Math.round(img.height * scale));
        const context = c.getContext("2d");
        if (!context) {
          reject(new Error("Браузер не поддерживает обработку изображений."));
          return;
        }
        context.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}
