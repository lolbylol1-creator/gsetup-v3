import { assetUrl } from "../utils/assets";
import { hashSecret } from "../utils/security";
import { isSafeContactUrl } from "../utils/url";
import type { GalleryImage } from "../components/ImageViewer";

export interface Solution {
  id: string;
  title: string;
  text: string;
  image: string;
  to: string;
  order: number;
  hidden: boolean;
}
export interface Stat {
  id: string;
  number: string;
  suffix: string;
  label: string;
  order: number;
}
export interface MountItem {
  id: string;
  name: string;
  price: string;
  unit: string;
  description: string;
  features: string[];
  order: number;
  hidden: boolean;
}
export interface DesignTier {
  id: string;
  name: string;
  price: string;
  duration: string;
  includes: string[];
  popular: boolean;
}
export interface DesignSection {
  id: string;
  title: string;
  text: string;
  image: string;
}
export interface DesignPage {
  title: string;
  lead: string;
  intro: string;
  note: string;
  tiers: DesignTier[];
  sections: DesignSection[];
  gallery: GalleryImage[];
}
export interface NavItem {
  id: string;
  label: string;
  kind: "section" | "page";
  target: string;
  order: number;
  hidden: boolean;
}
export type FooterIcon = "youtube" | "vk" | "instagram" | "telegram" | "whatsapp" | "phone";
export interface FooterSocial {
  id: string;
  icon: FooterIcon;
  label: string;
  url: string;
}
export interface FooterSettings {
  logo: boolean;
  navLinks: boolean;
  showAdminLink: boolean;
  adminLinkLabel: string;
  showLocation: boolean;
  location: string;
  locationSub: string;
  social: FooterSocial[];
  showSocial: boolean;
  scriptLines: string[];
  showScript: boolean;
  copyright: string;
}
export type EmployeeRole = "admin" | "manager" | "installer";
export interface Employee {
  id: string;
  name: string;
  login: string;
  role: EmployeeRole;
  /** SHA-256 хеш пароля (см. src/utils/security.ts), открытый пароль не хранится. */
  passwordHash: string;
  /** SHA-256 хеш контрольного кода восстановления. */
  recoveryCodeHash: string;
  phone: string;
  email: string;
  active: boolean;
  createdAt: string;
}
export interface HomeVisuals {
  heroImage: string;
  heroAlt: string;
  heroPosition: string;
  systemImages: GalleryImage[];
}

export const SEED_SOLUTIONS: Solution[] = [
  { id: "sol-1", title: "Игровые комнаты", text: "Полное проектирование и реализация под ключ", image: assetUrl("/images/sol-gaming-room.jpg"), to: "/catalog", order: 1, hidden: false },
  { id: "sol-2", title: "Рабочие места", text: "Эргономика, стиль и функциональность", image: assetUrl("/images/sol-workspace.jpg"), to: "/catalog", order: 2, hidden: false },
  { id: "sol-3", title: "RGB / Govee", text: "Подбор, монтаж и настройка подсветки", image: assetUrl("/images/sol-rgb.jpg"), to: "/catalog?cat=govee", order: 3, hidden: false },
  { id: "sol-4", title: "TV зоны", text: "Кинотеатр, консоли и мультимедиа", image: assetUrl("/images/sol-tv.jpg"), to: "/catalog?cat=tv", order: 4, hidden: false },
  { id: "sol-5", title: "Умный дом", text: "Интеграция с Алисой, Matter и др.", image: assetUrl("/images/sol-smart-home.jpg"), to: "/catalog?cat=yandex", order: 5, hidden: false },
];

export const SEED_STATS: Stat[] = [
  { id: "stat-1", number: "100", suffix: "+", label: "реализованных проектов", order: 1 },
  { id: "stat-2", number: "98", suffix: "%", label: "довольных клиентов", order: 2 },
  { id: "stat-3", number: "5 лет", suffix: "", label: "опыта в сфере игровых пространств", order: 3 },
];

export const SEED_MOUNT: MountItem[] = [
  {
    id: "mount-1",
    name: "Монтаж светодиодной ленты",
    price: "от 650",
    unit: "₽ / м",
    description: "Установка ленты в подготовленный профиль или на подготовленную поверхность с проверкой питания.",
    features: ["Разметка и раскрой", "Пайка и опрессовка соединений", "Фиксация ленты и контроль напряжения"],
    order: 1,
    hidden: false,
  },
  {
    id: "mount-2",
    name: "Монтаж алюминиевого профиля",
    price: "от 550",
    unit: "₽ / м",
    description: "Установка накладного или встраиваемого профиля с рассеивателем и заглушками.",
    features: ["Разметка трассы", "Установка креплений", "Монтаж рассеивателя и торцевых заглушек"],
    order: 2,
    hidden: false,
  },
  {
    id: "mount-3",
    name: "Световые панели и шторы",
    price: "от 1 200",
    unit: "₽ / шт.",
    description: "Монтаж световых панелей, штор и декоративных модулей с аккуратной разводкой кабелей.",
    features: ["Выбор точек крепления", "Скрытая разводка питания", "Согласование рисунка композиции"],
    order: 3,
    hidden: false,
  },
  {
    id: "mount-4",
    name: "TV-подсветка и световые колонки",
    price: "от 2 000",
    unit: "₽ / комплект",
    description: "Установка ленты, камеры и световых колонок за телевизором с калибровкой.",
    features: ["Монтаж ленты по периметру", "Установка и калибровка камеры", "Настройка сценариев просмотра"],
    order: 4,
    hidden: false,
  },
  {
    id: "mount-5",
    name: "Кабельные трассы и питание",
    price: "от 450",
    unit: "₽ / точка",
    description: "Прокладка кабелей питания и управления, установка блоков питания в доступных местах.",
    features: ["Штробление или кабель-канал", "Монтаж блоков питания", "Маркировка линий"],
    order: 5,
    hidden: false,
  },
  {
    id: "mount-6",
    name: "Настройка умного дома",
    price: "от 3 000",
    unit: "₽ / зона",
    description: "Подключение устройств к Алисе, Matter или Zigbee и объединение их в зоны.",
    features: ["Подключение к хабу", "Распределение по комнатам", "Голосовые команды и расписания"],
    order: 6,
    hidden: false,
  },
  {
    id: "mount-7",
    name: "Пусконаладка и сцены света",
    price: "от 4 000",
    unit: "₽ / зона",
    description: "Настройка световых сцен, яркости, температуры и сценариев для игр, работы и отдыха.",
    features: ["Сцены: игра, работа, кино, отдых", "Настройка пульсации и яркости", "Обучение работе с системой"],
    order: 7,
    hidden: false,
  },
  {
    id: "mount-8",
    name: "Замер и выезд в пределах СПб",
    price: "Бесплатно",
    unit: "",
    description: "Выезд специалиста, замер помещения и предварительный расчёт стоимости работ.",
    features: ["Замер помещения", "Фотофиксация точек", "Предварительная смета"],
    order: 8,
    hidden: false,
  },
];

export const SEED_DESIGN: DesignPage = {
  title: "Стоимость проектирования",
  lead: "Проект, с которого начинается ваш игровой сетап",
  intro:
    "Проектирование выполняется дизайнером интерьера с высшим профильным образованием. Вы получаете комплект документов, по которому можно закупать оборудование и вести монтаж без переделок.",
  note: "Итоговая стоимость зависит от площади, количества зон и объёма инженерных решений. Точная цена фиксируется после бесплатного замера.",
  tiers: [
    {
      id: "tier-1",
      name: "Концепт",
      price: "2 500 ₽ / м²",
      duration: "от 7 дней",
      includes: ["Планировочное решение", "2 3D-визуализации", "Цветовая и световая концепция", "Предварительная спецификация"],
      popular: false,
    },
    {
      id: "tier-2",
      name: "Полный проект",
      price: "4 500 ₽ / м²",
      duration: "от 14 дней",
      includes: ["Всё из пакета «Концепт»", "До 6 3D-визуализаций", "Развертки стен и чертежи", "План электрики и света", "Спецификация оборудования", "Помощь с закупкой"],
      popular: true,
    },
    {
      id: "tier-3",
      name: "Проект + надзор",
      price: "от 6 500 ₽ / м²",
      duration: "от 21 дня",
      includes: ["Всё из пакета «Полный проект»", "Авторский надзор на объекте", "Приёмка монтажа по проекту", "Настройка сцен света", "Финальная инструкция"],
      popular: false,
    },
  ],
  sections: [
    { id: "sec-1", title: "Планировочное решение", text: "Зонирование комнаты, расстановка мебели и техники, размещение точек питания.", image: assetUrl("/images/design-plan.svg") },
    { id: "sec-2", title: "3D-визуализации", text: "Фотореалистичный вид готового пространства в игровом, рабочем и кино-сценариях.", image: assetUrl("/images/viz-3d.jpg") },
    { id: "sec-3", title: "Развертки и чертежи", text: "Стеновые развертки с размерами для монтажа мебели, панелей и подсветки.", image: assetUrl("/images/design-elevations.svg") },
    { id: "sec-4", title: "Электрика и свет", text: "Планы розеток, выключателей, блоков питания и трасс для светодиодных лент.", image: assetUrl("/images/design-lighting.svg") },
    { id: "sec-5", title: "Спецификация оборудования", text: "Полный список лент, профилей, контроллеров, светильников и умных устройств с артикулами.", image: assetUrl("/images/design-specification.svg") },
    { id: "sec-6", title: "План интеграции", text: "Схема единой системы: как освещение, техника и умный дом работают вместе.", image: assetUrl("/images/system-iso.jpg") },
  ],
  gallery: [
    { src: assetUrl("/images/viz-3d.jpg"), alt: "3D-визуализация тёмного игрового интерьера" },
    { src: assetUrl("/images/sol-gaming-room.jpg"), alt: "Концепция игровой комнаты" },
    { src: assetUrl("/images/design-plan.svg"), alt: "Пример планировочного решения" },
    { src: assetUrl("/images/design-elevations.svg"), alt: "Пример чертежа разверток" },
    { src: assetUrl("/images/design-lighting.svg"), alt: "Пример плана электрики" },
    { src: assetUrl("/images/system-iso.jpg"), alt: "Схема интеграции оборудования" },
  ],
};

export const SEED_NAV: NavItem[] = [
  { id: "nav-services", label: "Услуги", kind: "section", target: "solutions", order: 1, hidden: false },
  { id: "nav-projects", label: "Проекты", kind: "page", target: "/projects", order: 2, hidden: false },
  { id: "nav-design", label: "Проектирование", kind: "page", target: "/design", order: 3, hidden: false },
  { id: "nav-mount", label: "Монтаж", kind: "page", target: "/mounting", order: 4, hidden: false },
  { id: "nav-catalog", label: "Каталог", kind: "page", target: "/catalog", order: 5, hidden: false },
  { id: "nav-govee", label: "Govee", kind: "page", target: "/catalog?cat=govee", order: 6, hidden: false },
  { id: "nav-process", label: "Как работаем", kind: "section", target: "process", order: 7, hidden: false },
  { id: "nav-contacts", label: "Контакты", kind: "section", target: "contacts", order: 8, hidden: false },
];

export const SEED_HOME_VISUALS: HomeVisuals = {
  heroImage: assetUrl("/images/hero.jpg"),
  heroAlt: "Игровая комната GSETUP",
  heroPosition: "65% center",
  systemImages: [{ src: assetUrl("/images/system-iso.jpg"), alt: "Схема игровой комнаты" }],
};

export const SEED_FOOTER: FooterSettings = {
  logo: true,
  navLinks: true,
  showAdminLink: true,
  adminLinkLabel: "Вход для сотрудников",
  showLocation: true,
  location: "Санкт-Петербург и ЛО",
  locationSub: "Выезд на замер — бесплатно",
  social: [
    { id: "soc-youtube", icon: "youtube", label: "YouTube", url: "" },
    { id: "soc-vk", icon: "vk", label: "VK", url: "" },
    { id: "soc-instagram", icon: "instagram", label: "Instagram", url: "" },
  ],
  showSocial: true,
  scriptLines: ["Good", "Games", "Better", "Life"],
  showScript: true,
  copyright: `© ${new Date().getFullYear()} Gaming Setup. Пространство. Технологии. Эмоции.`,
};

const FOOTER_ICONS: FooterIcon[] = ["youtube", "vk", "instagram", "telegram", "whatsapp", "phone"];

export function normalizeFooter(input: unknown): FooterSettings {
  if (!input || typeof input !== "object") return SEED_FOOTER;
  const raw = input as Partial<FooterSettings>;
  return {
    logo: typeof raw.logo === "boolean" ? raw.logo : SEED_FOOTER.logo,
    navLinks: typeof raw.navLinks === "boolean" ? raw.navLinks : SEED_FOOTER.navLinks,
    showAdminLink: typeof raw.showAdminLink === "boolean" ? raw.showAdminLink : SEED_FOOTER.showAdminLink,
    adminLinkLabel: typeof raw.adminLinkLabel === "string" && raw.adminLinkLabel.trim() ? raw.adminLinkLabel : SEED_FOOTER.adminLinkLabel,
    showLocation: typeof raw.showLocation === "boolean" ? raw.showLocation : SEED_FOOTER.showLocation,
    location: typeof raw.location === "string" ? raw.location : SEED_FOOTER.location,
    locationSub: typeof raw.locationSub === "string" ? raw.locationSub : SEED_FOOTER.locationSub,
    social: Array.isArray(raw.social) && raw.social.length
      ? raw.social
          .filter((s): s is FooterSocial => !!s && typeof s.id === "string" && FOOTER_ICONS.includes(s.icon))
          .map((s) => ({
            id: s.id,
            icon: s.icon,
            label: typeof s.label === "string" ? s.label : "",
            // Не пропускаем javascript:/data: и прочие опасные схемы из localStorage.
            url: typeof s.url === "string" && isSafeContactUrl(s.url) ? s.url.trim() : "",
          }))
      : SEED_FOOTER.social,
    showSocial: typeof raw.showSocial === "boolean" ? raw.showSocial : SEED_FOOTER.showSocial,
    scriptLines: Array.isArray(raw.scriptLines) ? raw.scriptLines.filter((l): l is string => typeof l === "string") : SEED_FOOTER.scriptLines,
    showScript: typeof raw.showScript === "boolean" ? raw.showScript : SEED_FOOTER.showScript,
    copyright: typeof raw.copyright === "string" ? raw.copyright : SEED_FOOTER.copyright,
  };
}

// Демо-доступ администратора: в коде хранятся только SHA-256 хеши пароля и контрольного кода.
// В рабочей версии авторизация и пароли должны проверяться на сервере.
export const SEED_EMPLOYEES: Employee[] = [
  {
    id: "emp-admin",
    name: "Администратор",
    login: "admin",
    role: "admin",
    passwordHash: "b40930d8d984d97cd8e735537c36074571c45873d0a1365dd38eb3b4d612b9e1",
    recoveryCodeHash: "78b0fef329e4d66dca8488e2fe7f805c22e5d9c78456423f971d78b354a773f8",
    phone: "+7 (921) 972-90-01",
    email: "info@gsetup.ru",
    active: true,
    createdAt: "2025-01-01T09:00:00.000Z",
  },
];

// SHA-256 хеши прежних демо-учётных данных администратора (сами значения в коде не хранятся).
const LEGACY_DEFAULT_PASSWORD_HASH = "a6baec55971236725bf1f085990fc6c99e45dc9f91b82b78d4c287a601147752";
const LEGACY_DEFAULT_RECOVERY_CODE_HASH = "7cb56e7acdd4cbbcbf1d9068dde6079449cde34e104d487cecb7224b4f293707";

/**
 * Приводит список сотрудников из localStorage к актуальному формату.
 * Старые записи с открытыми password/recoveryCode автоматически переводятся в хеши,
 * а дефолтный администратор прежней версии — на актуальные учётные данные из SEED_EMPLOYEES.
 */
export function normalizeEmployees(input: unknown): Employee[] {
  if (!Array.isArray(input) || !input.length) return SEED_EMPLOYEES;
  const seedAdmin = SEED_EMPLOYEES[0];
  const result: Employee[] = [];
  const seen = new Set<string>();
  for (const raw of input) {
    if (!raw || typeof raw !== "object") continue;
    const item = raw as Partial<Employee> & { password?: string; recoveryCode?: string };
    if (typeof item.id !== "string" || typeof item.login !== "string" || seen.has(item.id)) continue;
    seen.add(item.id);
    const login = item.login.trim();
    const role = item.role === "admin" || item.role === "manager" || item.role === "installer" ? item.role : "manager";
    let passwordHash =
      typeof item.passwordHash === "string" && item.passwordHash
        ? item.passwordHash
        : typeof item.password === "string"
          ? hashSecret(item.password)
          : "";
    let recoveryCodeHash =
      typeof item.recoveryCodeHash === "string" && item.recoveryCodeHash
        ? item.recoveryCodeHash
        : typeof item.recoveryCode === "string"
          ? hashSecret(item.recoveryCode)
          : "";
    // Старый дефолтный админ (в т. ч. уже смигрировавший в хеш) получает новые учётные данные.
    if (login.toLowerCase() === seedAdmin.login && role === "admin") {
      if (passwordHash === LEGACY_DEFAULT_PASSWORD_HASH) passwordHash = seedAdmin.passwordHash;
      if (recoveryCodeHash === LEGACY_DEFAULT_RECOVERY_CODE_HASH) recoveryCodeHash = seedAdmin.recoveryCodeHash;
    }
    result.push({
      id: item.id,
      name: typeof item.name === "string" ? item.name : "",
      login,
      role,
      passwordHash,
      recoveryCodeHash,
      phone: typeof item.phone === "string" ? item.phone : "",
      email: typeof item.email === "string" ? item.email : "",
      active: item.active !== false,
      createdAt: typeof item.createdAt === "string" ? item.createdAt : new Date().toISOString(),
    });
  }
  return result.length ? result : SEED_EMPLOYEES;
}

export const NAV_SECTIONS: { id: string; title: string; hint: string }[] = [
  { id: "solutions", title: "Наши решения", hint: "Карточки услуг на главной" },
  { id: "system", title: "Как одна система", hint: "Схема комнаты и преимущества" },
  { id: "design", title: "Проектирование (блок)", hint: "Блок с дизайнером на главной" },
  { id: "projects", title: "Проекты (блок)", hint: "Превью проектов на главной" },
  { id: "process", title: "Как мы работаем", hint: "8 шагов работы" },
  { id: "mount", title: "Монтаж", hint: "Цены на монтажные работы" },
  { id: "contacts", title: "Контакты", hint: "Блок связи внизу главной" },
  { id: "brands", title: "Карусель брендов", hint: "Бренды игрового оборудования" },
  { id: "catalog", title: "Каталог оборудования (блок)", hint: "Витрина категорий на главной" },
];

export const NAV_PAGES: { to: string; title: string }[] = [
  { to: "/", title: "Главная (/)" },
  { to: "/mounting", title: "Монтаж оборудования (/mounting)" },
  { to: "/catalog", title: "Каталог (/catalog)" },
  { to: "/catalog?cat=govee", title: "Govee в каталоге" },
  { to: "/catalog?cat=yeelight", title: "Yeelight в каталоге" },
  { to: "/catalog?cat=yandex", title: "Яндекс / Алиса в каталоге" },
  { to: "/catalog?cat=philips", title: "Philips Hue в каталоге" },
  { to: "/catalog?cat=led-strips", title: "LED-ленты" },
  { to: "/catalog?cat=cob-strips", title: "COB-ленты" },
  { to: "/catalog?cat=led-profiles", title: "Профили" },
  { to: "/projects", title: "Проекты (/projects)" },
  { to: "/design", title: "Проектирование (/design)" },
];
