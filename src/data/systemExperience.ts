import { assetUrl } from "../utils/assets";
import type { Product } from "../store";

export const SYSTEM_ZONE_IDS = [
  "gaming",
  "cabinets",
  "ceiling",
  "television",
  "tv-area",
  "floor",
  "relax",
] as const;
export type SystemZoneId = (typeof SYSTEM_ZONE_IDS)[number];

export interface ZoneLighting {
  enabled: boolean;
  color: string;
  brightness: number;
}
export type RoomLighting = Record<SystemZoneId, ZoneLighting>;

export interface SystemZoneConfig {
  id: SystemZoneId;
  number: number;
  name: string;
  badgeLabel: string;
  equipmentName: string;
  short?: string;
  equipmentDesc: string;
  defaultColor: string;
  defaultBrightness: number;
  category: string;
  productIds?: string[];
  productTypes?: string[];
  hidden: boolean;
  length?: string;
  // Normalized coordinates use a 1000x620 editor canvas and adapt to the image's natural aspect ratio.
  badgePos: [number, number];
  targetPos: [number, number];
  // SVG paths for realistic illumination overlay
  lightPath: string;
  ambientPolygon: string;
  // Position on top-down 2D floor plan (viewBox 0 0 300 300)
  planPos: [number, number];
  planPath: string;
}

export type SceneId = "gaming" | "cinema" | "work" | "relax" | "party" | "night";

export interface SystemSceneConfig {
  id: SceneId;
  name: string;
  hint: string;
  command: string;
  colors: Record<SystemZoneId, string>;
  brightness: Record<SystemZoneId, number>;
}

export interface SystemBlockFeature {
  id: string;
  title: string;
  icon: "settings" | "sync" | "design" | "tools";
}

export interface SystemBlockSettings {
  badge: string;
  title: string;
  subtitle: string;
  description: string;
  roomImage: string;
  features: SystemBlockFeature[];
  zones: SystemZoneConfig[];
  scenes: SystemSceneConfig[];
  aliceTitle: string;
  aliceDevice: string;
  aliceFeatures: string[];
  aliceCommands: { command: string; sceneId: SceneId }[];
  appTitle: string;
  appSubtitle: string;
  appFeatures: string[];
  whyTitle: string;
  whyPoints: string[];
}

export const SEED_SYSTEM_ZONES: SystemZoneConfig[] = [
  {
    id: "gaming",
    number: 1,
    name: "Игровой стол",
    badgeLabel: "Игровой стол",
    equipmentName: "Govee RGBIC LED Neon Rope",
    equipmentDesc: "Для игровой зоны стола. Премиальная равномерная световая линия.",
    length: "3 м (режется по меткам)",
    defaultColor: "#91EF4D",
    defaultBrightness: 95,
    category: "govee",
    hidden: false,
    short: "Govee Neon Rope / свет за мониторами",
    productIds: ["equipment-govee-desk-neon-3m", "equipment-govee-g1", "equipment-yeelight-monitor-pro"],
    productTypes: ["Neon Rope", "Подсветка монитора", "Лампа для монитора"],
    badgePos: [228, 354],
    targetPos: [343, 395],
    lightPath: "M195 450 L420 397 L448 430 L210 492 Z M258 285 L380 270 L380 385 L258 405 Z M385 270 L475 253 L475 365 L385 384 Z",
    ambientPolygon: "190,265 465,250 470,460 205,505",
    planPos: [685, 160],
    planPath: "M240 230 L360 230 L360 280 L240 280 Z",
  },
  {
    id: "cabinets",
    number: 2,
    name: "Мебель и полки",
    badgeLabel: "Мебель и полки",
    equipmentName: "Govee Strip Light 2 Pro",
    short: "Подсветка мебели и полок",
    equipmentDesc: "Для мебели и полок. Яркая и гибкая подсветка с индивидуальной адресацией.",
    length: "до 10 м (основная + расширения)",
    defaultColor: "#FFB049",
    defaultBrightness: 80,
    category: "govee",
    hidden: false,
    productIds: ["p1", "equipment-arlight-cob-3000", "equipment-arlight-mic-m"],
    productTypes: ["LED Strip", "COB Strip"],
    badgePos: [302, 130],
    targetPos: [345, 205],
    lightPath: "M228 160 L450 147 M231 205 L454 194 M235 247 L458 235 M241 287 L462 275",
    ambientPolygon: "218,112 482,95 490,304 228,323",
    planPos: [518, 83],
    planPath: "M85 160 L105 160 L105 300 L85 300 Z",
  },
  {
    id: "ceiling",
    number: 3,
    name: "Потолок",
    badgeLabel: "Потолок",
    equipmentName: "Govee RGBIC",
    short: "RGB-лента по потолочному периметру",
    equipmentDesc: "Для потолка. Создаёт объём и заполняет комнату атмосферным светом.",
    length: "по периметру помещения",
    defaultColor: "#50D6FF",
    defaultBrightness: 85,
    category: "govee",
    hidden: false,
    productIds: ["p1", "equipment-govee-m1-5m", "equipment-arlight-pds-s"],
    productTypes: ["LED Strip", "Светодиодный профиль"],
    badgePos: [622, 200],
    targetPos: [548, 224],
    lightPath: "M42 33 L480 22 L964 116",
    ambientPolygon: "25,0 495,0 982,92 962,155 480,55 45,92",
    planPos: [400, 260],
    planPath: "M200 80 L600 80 L600 105 L200 105 Z",
  },
  {
    id: "tv-area",
    number: 4,
    name: "ТВ-зона",
    badgeLabel: "ТВ-зона",
    equipmentName: "Govee TV Sync Box 2",
    short: "Градиентная подсветка ТВ-зоны",
    equipmentDesc: "Синхронизация подсветки с изображением на экране. Полное погружение в фильмы и игры.",
    length: "HDMI 2.1 / 4K 120Hz",
    defaultColor: "#A668FF",
    defaultBrightness: 90,
    category: "tv",
    hidden: false,
    productIds: ["equipment-hue-play-bars", "equipment-govee-gaming-bars", "equipment-yeelight-beam"],
    productTypes: ["Световые колонки"],
    badgePos: [708, 395],
    targetPos: [805, 422],
    lightPath: "M630 416 L925 488 M640 391 L770 420 M920 455 L947 461",
    ambientPolygon: "612,372 951,438 963,511 624,449",
    planPos: [228, 100],
    planPath: "M620 310 L690 310 L690 360 L620 360 Z",
  },
  {
    id: "television",
    number: 5,
    name: "Телевизор",
    badgeLabel: "Телевизор",
    equipmentName: "Govee TV Backlight 3 Lite",
    short: "Синхронизация цвета подсветки с экраном",
    equipmentDesc: "Адаптивная фоновая подсветка вокруг ТВ с расширением диапазона калибровки.",
    length: "для 55–65″ экранов",
    defaultColor: "#5999FF",
    defaultBrightness: 90,
    category: "govee",
    hidden: false,
    productIds: ["equipment-govee-tv-3-lite", "equipment-hue-tv-55", "equipment-govee-ai-sync-2"],
    productTypes: ["TV Backlight", "HDMI-синхронизация"],
    badgePos: [895, 174],
    targetPos: [682, 254],
    lightPath: "M666 196 L861 224 L861 417 L666 382 Z",
    ambientPolygon: "650,177 886,205 886,436 648,394",
    planPos: [375, 143],
    planPath: "M620 170 L690 170 L690 240 L620 240 Z",
  },
  {
    id: "floor",
    number: 6,
    name: "Напольная подсветка",
    badgeLabel: "Напольная подсветка",
    equipmentName: "Govee Strip Light 2 Pro",
    short: "Подсветка тумбы и нижнего контура",
    equipmentDesc: "Напольная подсветка. Делает пространство визуально больше и добавляет глубину.",
    length: "по периметру плинтуса",
    defaultColor: "#FFC554",
    defaultBrightness: 75,
    category: "govee",
    hidden: false,
    productIds: ["equipment-arlight-cob-2700", "equipment-arlight-cob-3000", "equipment-arlight-pds-s"],
    productTypes: ["COB Strip", "Светодиодный профиль"],
    badgePos: [923, 486],
    targetPos: [852, 460],
    lightPath: "M635 424 L963 459 L965 491 L641 461",
    ambientPolygon: "620,410 975,448 975,508 625,465",
    planPos: [400, 320],
    planPath: "M70 70 L730 70 L730 450 L70 450 Z",
  },
  {
    id: "relax",
    number: 7,
    name: "Зона отдыха",
    badgeLabel: "Зона отдыха",
    equipmentName: "Govee Floor Lamp 2",
    short: "Отдельный торшер возле дивана",
    equipmentDesc: "Мягкий вечерний торшер и фоновое лаунж-освещение возле дивана.",
    length: "1725 лм / RGBICWW",
    defaultColor: "#FF8A65",
    defaultBrightness: 65,
    category: "yandex",
    hidden: false,
    productIds: ["equipment-govee-floor-lamp-2", "equipment-yandex-ambient-lamp", "equipment-govee-table-lamp-2"],
    productTypes: ["Торшер", "Настольная лампа"],
    badgePos: [905, 548],
    targetPos: [855, 560],
    lightPath: "M735 432 C835 400 921 426 990 485 M750 457 C841 432 924 452 988 503",
    ambientPolygon: "718,405 975,416 1000,535 760,565",
    planPos: [572, 412],
    planPath: "M300 400 L500 400 L500 445 L300 445 Z",
  },
];

export const SEED_SYSTEM_SCENES: SystemSceneConfig[] = [
  {
    id: "gaming",
    name: "Игры",
    hint: "Динамичная подсветка, полное погружение",
    command: "Алиса, включи игровую атмосферу",
    colors: {
      gaming: "#91EF4D",
      cabinets: "#FF8C38",
      ceiling: "#50D6FF",
      "tv-area": "#A668FF",
      television: "#5999FF",
      floor: "#FFC554",
      relax: "#A668FF",
    },
    brightness: {
      gaming: 100,
      cabinets: 85,
      ceiling: 90,
      "tv-area": 90,
      television: 95,
      floor: 70,
      relax: 60,
    },
  },
  {
    id: "cinema",
    name: "Кино",
    hint: "Синхронизация с экраном, мягкий фон",
    command: "Алиса, включи режим кино",
    colors: {
      gaming: "#2F5038",
      cabinets: "#593F78",
      ceiling: "#304E72",
      "tv-area": "#8C58FF",
      television: "#5088FF",
      floor: "#704E2D",
      relax: "#593F78",
    },
    brightness: {
      gaming: 15,
      cabinets: 25,
      ceiling: 20,
      "tv-area": 85,
      television: 100,
      floor: 30,
      relax: 20,
    },
  },
  {
    id: "work",
    name: "Работа",
    hint: "Комфортный белый свет 4000K",
    command: "Алиса, включи рабочий свет",
    colors: {
      gaming: "#F0F6FA",
      cabinets: "#EAF2F6",
      ceiling: "#FFFFFF",
      "tv-area": "#DCE6EC",
      television: "#DCE6EC",
      floor: "#F0E9DF",
      relax: "#FFF3E2",
    },
    brightness: {
      gaming: 95,
      cabinets: 70,
      ceiling: 100,
      "tv-area": 30,
      television: 0,
      floor: 20,
      relax: 40,
    },
  },
  {
    id: "relax",
    name: "Отдых",
    hint: "Тёплая и уютная атмосфера 2700K",
    command: "Алиса, включи свет для отдыха",
    colors: {
      gaming: "#FFAA5A",
      cabinets: "#FFB86B",
      ceiling: "#FFC57E",
      "tv-area": "#FF9C45",
      television: "#FF9C45",
      floor: "#FFAD4F",
      relax: "#FFA34D",
    },
    brightness: {
      gaming: 25,
      cabinets: 55,
      ceiling: 40,
      "tv-area": 35,
      television: 0,
      floor: 50,
      relax: 85,
    },
  },
  {
    id: "party",
    name: "Вечеринка",
    hint: "Музыка + динамические эффекты",
    command: "Алиса, включи вечеринку",
    colors: {
      gaming: "#FF4593",
      cabinets: "#C052FF",
      ceiling: "#3EE8FF",
      "tv-area": "#FF4593",
      television: "#91EF4D",
      floor: "#FFE838",
      relax: "#C052FF",
    },
    brightness: {
      gaming: 100,
      cabinets: 100,
      ceiling: 100,
      "tv-area": 100,
      television: 100,
      floor: 90,
      relax: 90,
    },
  },
  {
    id: "night",
    name: "Ночной режим",
    hint: "Мягкая подсветка для комфорта",
    command: "Алиса, включи ночную подсветку",
    colors: {
      gaming: "#FF9030",
      cabinets: "#FF9030",
      ceiling: "#FF9030",
      "tv-area": "#FF9030",
      television: "#FF9030",
      floor: "#FF8526",
      relax: "#FF8526",
    },
    brightness: {
      gaming: 0,
      cabinets: 10,
      ceiling: 0,
      "tv-area": 0,
      television: 0,
      floor: 28,
      relax: 12,
    },
  },
];

export const SEED_SYSTEM_BLOCK: SystemBlockSettings = {
  badge: "СВЕТ. АТМОСФЕРА. ТЕХНОЛОГИИ.",
  title: "ЕДИНАЯ СИСТЕМА GSETUP",
  subtitle: "Свет, техника и управление работают вместе",
  description:
    "Комплексное решение с подсветкой Govee, интеграцией с Алисой и полной синхронизацией всех устройств. Создаём пространство, в котором каждая деталь работает на твою атмосферу.",
  roomImage: assetUrl("/images/system-iso.jpg"),
  features: [
    { id: "f-smart", title: "Умное управление", icon: "settings" },
    { id: "f-sync", title: "Полная синхронизация", icon: "sync" },
    { id: "f-design", title: "Премиальный дизайн", icon: "design" },
    { id: "f-install", title: "Профессиональный монтаж", icon: "tools" },
  ],
  zones: SEED_SYSTEM_ZONES,
  scenes: SEED_SYSTEM_SCENES,
  aliceTitle: "УПРАВЛЕНИЕ ЧЕРЕЗ АЛИСУ",
  aliceDevice: "Яндекс Станция с Алисой",
  aliceFeatures: [
    "Голосовое управление",
    "Включение сцен",
    "Регулировка яркости",
    "Изменение цвета",
    "Сценарии под разные ситуации",
    "Интеграция с умным домом",
  ],
  aliceCommands: [
    { command: "«Алиса, включи игровую атмосферу»", sceneId: "gaming" },
    { command: "«Алиса, сделай синий цвет»", sceneId: "work" },
    { command: "«Алиса, приглуши свет»", sceneId: "relax" },
    { command: "«Алиса, включи режим кино»", sceneId: "cinema" },
    { command: "«Алиса, выключи подсветку»", sceneId: "night" },
  ],
  appTitle: "УПРАВЛЕНИЕ",
  appSubtitle: "В ПРИЛОЖЕНИИ Govee",
  appFeatures: [
    "Миллионы цветов",
    "Готовые сцены",
    "Синхронизация с музыкой",
    "Создание своих сценариев",
    "Объединение всех устройств",
    "Дистанционное управление",
  ],
  whyTitle: "ПОЧЕМУ Gaming Setup?",
  whyPoints: [
    "Профессиональный подбор оборудования",
    "3D-проект и схема размещения",
    "Интеграция с Алисой и умным домом",
    "Профессиональный монтаж",
    "Гарантия и поддержка 2 года",
  ],
};

// Previous seed planPos values (old furniture layout). If a saved draft still
// carries one of them verbatim, it is silently upgraded to the new layout so
// the zone buttons sit on the right furniture in the 3D model.
const LEGACY_PLAN_POS: Partial<Record<SystemZoneId, string[]>> = {
  gaming: ["[300,250]"],
  cabinets: ["[130,220]"],
  ceiling: ["[400,100]", "[400,150]"],
  "tv-area": ["[650,330]", "[375,83]", "[245,83]"],
  television: ["[680,200]", "[375,143]"],
  floor: ["[400,480]"],
  relax: ["[400,420]"],
};

export function normalizeSystemBlock(input: unknown): SystemBlockSettings {
  if (!input || typeof input !== "object") return SEED_SYSTEM_BLOCK;
  const raw = input as Partial<SystemBlockSettings>;
  return {
    badge: typeof raw.badge === "string" && raw.badge.trim() ? raw.badge : SEED_SYSTEM_BLOCK.badge,
    title: typeof raw.title === "string" && raw.title.trim() ? raw.title : SEED_SYSTEM_BLOCK.title,
    subtitle: typeof raw.subtitle === "string" && raw.subtitle.trim() ? raw.subtitle : SEED_SYSTEM_BLOCK.subtitle,
    description: typeof raw.description === "string" ? raw.description : SEED_SYSTEM_BLOCK.description,
    roomImage: typeof raw.roomImage === "string" && raw.roomImage.trim() ? raw.roomImage : SEED_SYSTEM_BLOCK.roomImage,
    features: Array.isArray(raw.features) && raw.features.length ? raw.features : SEED_SYSTEM_BLOCK.features,
    zones: Array.isArray(raw.zones) && raw.zones.length
      ? raw.zones.map((z, idx) => {
          const seed = SEED_SYSTEM_ZONES.find((s) => s.id === z.id)!;
          const merged = { ...seed, ...z, number: idx + 1 };
          if (LEGACY_PLAN_POS[z.id]?.includes(JSON.stringify(merged.planPos))) {
            merged.planPos = seed.planPos;
          }
          return merged;
        })
      : SEED_SYSTEM_ZONES,
    scenes: Array.isArray(raw.scenes) && raw.scenes.length ? raw.scenes : SEED_SYSTEM_SCENES,
    aliceTitle: typeof raw.aliceTitle === "string" ? raw.aliceTitle : SEED_SYSTEM_BLOCK.aliceTitle,
    aliceDevice: typeof raw.aliceDevice === "string" ? raw.aliceDevice : SEED_SYSTEM_BLOCK.aliceDevice,
    aliceFeatures: Array.isArray(raw.aliceFeatures) ? raw.aliceFeatures : SEED_SYSTEM_BLOCK.aliceFeatures,
    aliceCommands: Array.isArray(raw.aliceCommands) ? raw.aliceCommands : SEED_SYSTEM_BLOCK.aliceCommands,
    appTitle: typeof raw.appTitle === "string" ? raw.appTitle : SEED_SYSTEM_BLOCK.appTitle,
    appSubtitle: typeof raw.appSubtitle === "string" ? raw.appSubtitle : SEED_SYSTEM_BLOCK.appSubtitle,
    appFeatures: Array.isArray(raw.appFeatures) ? raw.appFeatures : SEED_SYSTEM_BLOCK.appFeatures,
    whyTitle: typeof raw.whyTitle === "string" ? raw.whyTitle : SEED_SYSTEM_BLOCK.whyTitle,
    whyPoints: Array.isArray(raw.whyPoints) ? raw.whyPoints : SEED_SYSTEM_BLOCK.whyPoints,
  };
}

export function lightingFromScene(scene: SystemSceneConfig, zones: SystemZoneConfig[]): RoomLighting {
  const result: Partial<RoomLighting> = {};
  for (const z of zones) {
    const color = scene.colors[z.id] || z.defaultColor;
    const brightness = scene.brightness[z.id] !== undefined ? scene.brightness[z.id] : z.defaultBrightness;
    result[z.id] = {
      enabled: brightness > 0,
      color,
      brightness,
    };
  }
  return result as RoomLighting;
}

export const isZoneActive = (lighting: ZoneLighting | undefined) => !!lighting && lighting.enabled && lighting.brightness > 0;

export function findProductsForZone(zone: SystemZoneConfig, products: Product[]): Product[] {
  const visible = products.filter((p) => !p.hidden);
  // Match by keyword in name/type/sku
  const matched = visible.filter((p) => {
    const text = `${p.name} ${p.type} ${p.short} ${p.brand}`.toLowerCase();
    const target = `${zone.name} ${zone.equipmentName}`.toLowerCase();
    return (
      (target.includes("стол") && (text.includes("neon") || text.includes("стол") || text.includes("desk"))) ||
      (target.includes("полк") && (text.includes("m1") || text.includes("strip 2") || text.includes("cob"))) ||
      (target.includes("потолок") && (text.includes("rgbic") || text.includes("strip") || text.includes("профиль"))) ||
      (target.includes("тв") && (text.includes("tv") || text.includes("sync") || text.includes("backlight"))) ||
      (target.includes("пол") && (text.includes("cob") || text.includes("плинтус") || text.includes("лента"))) ||
      (target.includes("отдых") && (text.includes("floor") || text.includes("торшер") || text.includes("лампа")))
    );
  });
  return matched.slice(0, 3);
}

// Backwards-compatible aliases used by the interactive homepage.
export const SYSTEM_ZONES = SEED_SYSTEM_ZONES;
export const LIGHTING_SCENES = SEED_SYSTEM_SCENES;
export const lightingForScene = (scene: SystemSceneConfig, zones = SEED_SYSTEM_ZONES) => lightingFromScene(scene, zones);
export const zoneIsLit = isZoneActive;

export function findZoneProducts(zone: SystemZoneConfig, products: Product[]): Product[] {
  const available = products.filter((product) => !product.hidden);
  const preferredIds = zone.productIds || [];
  const preferred = preferredIds.flatMap((id) => {
    const product = available.find((item) => item.id === id);
    return product ? [product] : [];
  });
  const used = new Set(preferred.map((product) => product.id));
  const fallback = available.filter((product) => {
    if (used.has(product.id)) return false;
    const searchable = `${product.name} ${product.type} ${product.short} ${product.tags.join(" ")}`.toLocaleLowerCase("ru");
    return (zone.productTypes || []).some((type) => searchable.includes(type.toLocaleLowerCase("ru"))) || product.categoryId === zone.category;
  });
  return [...preferred, ...fallback].slice(0, 3);
}
