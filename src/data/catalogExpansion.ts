import type { Category, Product, Spec } from "../store";

export const CATALOG_UPDATE_ID = "lighting-expansion-2026-01";

export const EXTRA_CATEGORIES: Category[] = [
  { id: "yandex", name: "Яндекс / Алиса", emoji: "", order: 14 },
  { id: "philips", name: "Philips Hue", emoji: "", order: 15 },
  { id: "led-strips", name: "LED-ленты", emoji: "", order: 16 },
  { id: "cob-strips", name: "COB-ленты", emoji: "", order: 17 },
  { id: "led-profiles", name: "Светодиодные профили", emoji: "", order: 18 },
];

interface Listing {
  key: string;
  name: string;
  type: string;
  short: string;
  detail: string;
  sku?: string;
  length?: string;
  matter?: boolean;
  chroma?: boolean;
  compat?: string[];
  tags?: string[];
  specs?: [string, string][];
  url?: string;
}

interface BrandGroup {
  brand: string;
  categoryId: string;
  url: string;
  compat: string[];
  notice?: string;
}

function productsFor(group: BrandGroup, listings: Listing[]): Product[] {
  return listings.map((item) => {
    const specs: Spec[] = [
      { k: "Производитель", v: group.brand },
      { k: "Тип", v: item.type },
      ...(item.sku ? [{ k: "Модель / артикул", v: item.sku }] : []),
      ...(item.length ? [{ k: "Длина", v: item.length }] : []),
      ...(item.specs || []).map(([k, v]) => ({ k, v })),
    ];
    return {
      id: `equipment-${item.key}`,
      name: item.name,
      sku: item.sku || "",
      brand: group.brand,
      categoryId: group.categoryId,
      type: item.type,
      length: item.length || "",
      matter: item.matter ?? false,
      chroma: item.chroma ?? false,
      price: 0,
      inStock: false,
      hidden: false,
      images: [],
      short: item.short,
      description: `${item.detail}${group.notice ? `\n\n${group.notice}` : ""}\n\nЦена, доступность и региональная комплектация уточняются при подборе.`,
      specs,
      compat: [...new Set([
        ...group.compat,
        ...(item.compat || []),
        ...(item.matter && !group.compat.some((value) => value.includes("Алиса")) ? ["Алиса через Matter-хаб"] : []),
      ])],
      tags: [...new Set([group.brand, item.type, ...(item.tags || []), ...(item.matter ? ["Matter"] : []), ...(item.chroma ? ["Razer Chroma"] : [])])],
      manufacturerUrl: item.url || group.url,
      seoTitle: `${item.name} - каталог GSETUP`,
      seoDesc: `${item.short}. Подбор и установка оборудования для вашего пространства.`,
    };
  });
}

// Prices and local stock are deliberately not copied from foreign retail stores.
const govee = productsFor({
  brand: "Govee", categoryId: "govee", url: "https://us.govee.com/collections/all-products", compat: ["Govee Home"],
  notice: "Поддержка голосовых платформ зависит от модели, региона и прошивки. Наличие Matter отмечено только у подтверждённых моделей; интеграция с Алисой требует совместимого Matter-хаба.",
}, [
  {
    key: "govee-floor-lamp-2", name: "Govee Floor Lamp 2", sku: "H607C", type: "Торшер", matter: true,
    short: "Умный RGBICWW-торшер с подсветкой основания",
    detail: "Вертикальный торшер для отражённого света у стены. Раздельные цветовые зоны, музыкальные эффекты и настройка белого света подходят для игровой комнаты и зоны отдыха.",
    specs: [["Световой поток", "1725 лм"], ["Белый свет", "2200-6500 K"], ["Подключение", "Wi-Fi 2,4 ГГц, Bluetooth"]],
    compat: ["Alexa", "Google", "Matter"], tags: ["RGBICWW"], url: "https://us.govee.com/products/govee-floor-lamp-2",
  },
  {
    key: "govee-lyra", name: "Govee Lyra RGBICWW Corner Floor Lamp", sku: "H6072", type: "Торшер",
    short: "Угловой торшер для цветной подсветки стены",
    detail: "Тонкий напольный светильник Lyra создаёт отражённое RGBICWW-освещение. Цветовые и музыкальные сценарии настраиваются в Govee Home.",
    specs: [["Свечение", "RGBICWW"], ["Установка", "Напольная, у стены или в углу"]],
    tags: ["Lyra", "RGBICWW"], url: "https://us.govee.com/collections/indoor-lights/products/govee-lyra-floor-lamp",
  },
  {
    key: "govee-table-lamp-2", name: "Govee Table Lamp 2", sku: "H6022", type: "Настольная лампа", matter: true,
    short: "RGBICWW-лампа с белым светом и цветными сценами",
    detail: "Компактная настольная лампа для прикроватной тумбы, стола и полки. Позволяет менять яркость, белый свет и цветовые сценарии через приложение или совместимую платформу.",
    specs: [["Световой поток", "500 лм"], ["Белый свет", "2700-6500 K"]],
    compat: ["Alexa", "Google", "Matter"], tags: ["RGBICWW"], url: "https://us.govee.com/products/led-table-lamp-2",
  },
  {
    key: "govee-curtain-2", name: "Govee Curtain Lights 2", sku: "H70B3", type: "Световая штора", matter: true,
    short: "Световая штора 1,5 × 2 м, 520 светодиодов",
    detail: "RGBIC-штора для световых рисунков и анимаций. В Govee Home можно создавать собственные эффекты, загружать изображения и выбирать музыкальные режимы.",
    specs: [["Размер", "1,5 × 2 м"], ["Светодиоды", "520 шт."], ["Защита световой части", "IP65"]],
    compat: ["Alexa", "Google", "Matter"], tags: ["RGBIC", "гирлянда"], url: "https://us.govee.com/products/govee-curtain-lights-2",
  },
  {
    key: "govee-tv-3-lite", name: "Govee TV Backlight 3 Lite, 55-65 дюймов", sku: "H6099", type: "TV Backlight",
    short: "Подсветка телевизора с камерой цветовой синхронизации",
    detail: "Камера считывает цвета экрана и переносит их на ленту за телевизором. Комплект предназначен для экранов 55-65 дюймов; точность зависит от калибровки и внешнего освещения.",
    specs: [["Диагональ ТВ", "55-65 дюймов"], ["Синхронизация", "Камера Envisual"], ["Свечение", "RGBICW"]],
    tags: ["телевизор", "камера", "DreamView"], url: "https://us.govee.com/collections/tv-lights",
  },
  {
    key: "govee-tv-3-lite-kit", name: "Govee TV Backlight 3 Lite Kit", sku: "H605A", type: "TV Backlight",
    short: "Подсветка ТВ и две световые колонки в одном наборе",
    detail: "Набор объединяет ленту, камеру и два светильника для подсветки вокруг экрана. DreamView помогает согласовать световые эффекты с другими совместимыми устройствами Govee.",
    specs: [["Диагональ ТВ", "55-65 дюймов"], ["Комплект", "Лента, камера, 2 световые колонки"]],
    compat: ["Alexa", "Google"], tags: ["DreamView"], url: "https://us.govee.com/products/govee-tv-backlight-3-lite-kit",
  },
  {
    key: "govee-envisual-t2", name: "Govee Envisual TV Backlight T2", type: "TV Backlight",
    short: "RGBIC-подсветка телевизора с двойной камерой",
    detail: "Двухкамерная система Envisual считывает цветовые зоны экрана для синхронизации фонового освещения. Размер комплекта подбирается под диагональ телевизора.",
    specs: [["Синхронизация", "Двойная камера"], ["Размер комплекта", "Подбирается по диагонали ТВ"]],
    tags: ["Envisual", "RGBIC"], url: "https://us.govee.com/collections/tv-lights",
  },
  {
    key: "govee-ai-sync-2", name: "Govee AI Sync Box Kit 2", type: "HDMI-синхронизация",
    short: "Синхронизация подсветки по HDMI-сигналу",
    detail: "Комплект для переноса цветов изображения на подсветку через HDMI. Совместимость с разрешением, частотой кадров и форматом сигнала уточняется для конкретной версии набора.",
    specs: [["Источник синхронизации", "HDMI"], ["Применение", "Игровой монитор или телевизор"]],
    tags: ["HDMI", "gaming", "DreamView"], url: "https://us.govee.com/collections/gaming-lights",
  },
  {
    key: "govee-desk-neon-3m", name: "Govee Neon Rope Light for Desks, 3 м", sku: "H61C3", type: "Neon Rope", length: "3 м", chroma: true,
    short: "Гибкая RGBIC-подсветка кромки игрового стола",
    detail: "Неоновая лента для контура столешницы. Поддерживает многоцветные сцены; для компьютерной синхронизации используется совместимая версия Govee Desktop.",
    specs: [["Монтаж", "По кромке стола"], ["Свечение", "RGBIC"]],
    compat: ["Razer Chroma"], tags: ["стол", "gaming"], url: "https://ca.govee.com/collections/gaming-desk-setup",
  },
  {
    key: "govee-gaming-bars", name: "Govee RGBIC Wi-Fi Gaming Light Bars", type: "Световые колонки",
    short: "Игровые световые колонки с контроллером",
    detail: "Компактные светильники для установки рядом с монитором. Создают цветные акценты на стене и музыкальные эффекты без дополнительной ленты по периметру стола.",
    specs: [["Применение", "Подсветка игрового места"], ["Свечение", "RGBIC"]],
    tags: ["gaming", "RGBIC"], url: "https://us.govee.com/collections/gaming-lights",
  },
  {
    key: "govee-glide-wall", name: "Govee Glide Wall Light", type: "Настенный светильник",
    short: "Модульная световая линия для стены",
    detail: "Соединяемые световые сегменты позволяют собрать акцентную композицию за столом или в зоне отдыха. Форма и количество сегментов зависят от комплектации.",
    specs: [["Монтаж", "Настенный"], ["Конструкция", "Модульные сегменты"]],
    tags: ["Glide", "RGBIC"], url: "https://us.govee.com/collections/gaming-lights",
  },
  {
    key: "govee-glide-y", name: "Govee Glide RGBIC Y Lights", type: "Panels",
    short: "Y-образные световые модули для игровой стены",
    detail: "Геометрические RGBIC-модули для декоративных настенных композиций. Цвет, яркость и сценарии задаются в приложении Govee Home.",
    specs: [["Форма", "Y-образные модули"], ["Монтаж", "Настенный"]],
    tags: ["Glide", "RGBIC", "панели"], url: "https://us.govee.com/collections/gaming-lights",
  },
  {
    key: "govee-hexa-ultra", name: "Govee Glide Hexagon Light Panels Ultra", type: "Panels",
    short: "Шестигранные панели с подсветкой поверхности и граней",
    detail: "Настенные панели Ultra используют многослойный световой рисунок для эффекта глубины. Состав набора и число модулей согласуются при подборе.",
    specs: [["Форма", "Шестигранная"], ["Световые зоны", "Поверхность и линии"]],
    tags: ["Glide", "Ultra", "панели"], url: "https://us.govee.com/collections/gaming-lights",
  },
  {
    key: "govee-g1", name: "Govee Gaming Light Strip G1", sku: "H6609", type: "Подсветка монитора", chroma: true,
    short: "Лента для синхронизации с изображением на мониторе",
    detail: "Подсветка четырёх сторон монитора с программной цветовой синхронизацией. Размер комплекта выбирается под экран, для эффектов ПК используется Govee Desktop.",
    specs: [["Синхронизация", "Программная, Govee Desktop"], ["Размер", "Подбирается под монитор"]],
    compat: ["Razer Chroma"], tags: ["VibraMatch", "gaming"], url: "https://us.govee.com/collections/gaming-lights",
  },
  {
    key: "govee-cob-pro-3m", name: "Govee COB Strip Light Pro, 3 м", sku: "H61E5", type: "COB Strip", length: "3 м", chroma: true,
    short: "Умная COB-лента с непрерывной световой линией",
    detail: "COB-конструкция делает световую линию визуально более однородной, чем у лент с отдельными открытыми светодиодами. Модель включена в список устройств Govee Desktop.",
    specs: [["Технология", "COB"], ["Управление", "Govee Home / совместимая версия Govee Desktop"]],
    compat: ["Razer Chroma"], tags: ["COB", "сплошное свечение"], url: "https://us.govee.com/collections/strip-lights",
  },
  {
    key: "govee-m1-5m", name: "Govee LED Strip Light M1, 5 м", sku: "H61E0", type: "LED Strip", length: "5 м", chroma: true,
    short: "RGBIC-лента M1 для контурной подсветки",
    detail: "Лента для подсветки мебели, ниш и периметра комнаты. Для игровой синхронизации используется Govee Desktop; версия и комплект подключения уточняются при заказе.",
    specs: [["Свечение", "RGBIC"], ["Применение", "Контурная подсветка интерьера"]],
    compat: ["Razer Chroma"], tags: ["M1", "RGBIC"], url: "https://us.govee.com/collections/strip-lights",
  },
  {
    key: "govee-outdoor-neon-10m", name: "Govee RGBIC Outdoor Neon Rope Light, 10 м", sku: "H61A8", type: "Neon Rope", length: "10 м",
    short: "Гибкая неоновая линия для наружной подсветки",
    detail: "Неоновый шнур для декоративной подсветки наружных контуров. Класс защиты конкретной поставки и условия размещения блока питания необходимо согласовать до монтажа.",
    specs: [["Применение", "Декоративная наружная подсветка"], ["Свечение", "RGBIC"]],
    tags: ["наружная подсветка", "RGBIC"], url: "https://us.govee.com/collections/strip-lights",
  },
  {
    key: "govee-rgbic-10m", name: "Govee RGBIC LED Strip Light, 10 м", sku: "H618C", type: "LED Strip", length: "10 м", chroma: true,
    short: "Многоцветная лента для протяжённых контуров",
    detail: "RGBIC-лента с управлением отдельными цветными участками через приложение. Модель H618C поддерживается Govee Desktop для совместимых эффектов ПК.",
    specs: [["Свечение", "RGBIC"], ["Модель", "H618C"]],
    compat: ["Razer Chroma"], tags: ["RGBIC"], url: "https://desktop.govee.com/desktop/devices",
  },
]);

const yeelight = productsFor({
  brand: "Yeelight", categoryId: "yeelight", url: "https://store.yeelight.com/collections/all-lights", compat: ["Yeelight"],
  notice: "Региональная версия устройства и приложения должны совпадать. Совместимость с голосовым помощником и игровыми платформами уточняется для выбранной комплектации.",
}, [
  {
    key: "yeelight-monitor-pro", name: "Yeelight Monitor Light Bar Pro", type: "Лампа для монитора", chroma: true,
    short: "Рабочий свет и RGB-подсветка за монитором",
    detail: "Надэкранный светильник освещает стол, а задняя RGB-зона создаёт атмосферу. Для игровых эффектов используется Yeelight Station и совместимая конфигурация ПК.",
    specs: [["Назначение", "Освещение стола и RGB-акцент"], ["Монтаж", "На монитор"]], compat: ["Razer Chroma"], tags: ["gaming"],
  },
  {
    key: "yeelight-pura-lite", name: "Yeelight Pura Monitor Light Bar Lite", type: "Лампа для монитора",
    short: "Компактный надэкранный светильник для работы",
    detail: "Светильник для локального освещения клавиатуры и рабочей поверхности. Не требует места на столе; подходит для спокойного рабочего сетапа.",
    specs: [["Монтаж", "На монитор"], ["Назначение", "Рабочий белый свет"]], tags: ["Pura", "рабочее место"],
  },
  {
    key: "yeelight-aries", name: "Yeelight Monitor Light Bar Aries", type: "Лампа для монитора",
    short: "Световая панель для рабочего места",
    detail: "Мониторная лампа серии Aries для освещения стола. Крепление подбирается с учётом толщины и формы корпуса монитора.",
    specs: [["Серия", "Aries"], ["Монтаж", "На монитор"]], tags: ["рабочее место"],
  },
  {
    key: "yeelight-beam", name: "Yeelight Beam RGBIC Light Bar", type: "Световые колонки",
    short: "RGBIC-светильник для игрового стола",
    detail: "Beam создаёт цветовые акценты рядом с монитором. Музыкальные и программные эффекты помогают согласовать освещение с атмосферой сетапа.",
    specs: [["Свечение", "RGBIC"], ["Назначение", "Игровая подсветка"]], tags: ["Beam", "RGBIC", "gaming"],
  },
  {
    key: "yeelight-curtain", name: "Yeelight Curtain Lights", type: "Световая штора",
    short: "Световая штора с цветными эффектами",
    detail: "Декоративная штора для окон, стен и фоновой зоны стрима. Размер и состав набора подбираются под место установки.",
    specs: [["Применение", "Декоративное освещение"], ["Комплектация", "Уточняется по размеру"]], tags: ["гирлянда"],
  },
  {
    key: "yeelight-obsid", name: "Yeelight Obsid RGBIC Light Strip", type: "LED Strip",
    short: "RGBIC-лента для многоцветной контурной подсветки",
    detail: "Лента серии Obsid для цветных акцентов в игровом пространстве. Длина и набор питания уточняются при комплектации проекта.",
    specs: [["Серия", "Obsid"], ["Свечение", "RGBIC"]], tags: ["RGBIC", "LED"],
  },
  {
    key: "yeelight-basic-strip", name: "Yeelight RGBIC LED Basic Strip Lights", type: "LED Strip",
    short: "Базовая RGBIC-лента для мебели и ниш",
    detail: "Декоративная лента для фоновой подсветки полок, стола и стен. Условия резки и удлинения зависят от конкретной комплектации.",
    specs: [["Свечение", "RGBIC"], ["Монтаж", "Контурная подсветка"]], tags: ["RGBIC", "LED"],
  },
  {
    key: "yeelight-panels", name: "Yeelight Smart LED Light Panels", type: "Panels", chroma: true,
    short: "Умные модульные панели для игровой стены",
    detail: "Световые панели для сборки настенной композиции. Поддерживаемые эффекты Yeelight Station зависят от версии приложения и набора.",
    specs: [["Конструкция", "Модульная"], ["Монтаж", "Настенный"]], compat: ["Razer Chroma"], tags: ["панели"],
  },
  {
    key: "yeelight-cube-matrix", name: "Yeelight Cube Smart Lamp Matrix", type: "Световой модуль", matter: true,
    short: "Матричный световой куб для пиксельных композиций",
    detail: "Модуль Matrix входит в семейство Cube. Для работы нужен совместимый базовый блок: проверьте, входит ли он в выбранный комплект.",
    specs: [["Семейство", "Cube"], ["Модуль", "Matrix"], ["Базовый блок", "Нужен, комплектация уточняется"]],
    compat: ["Matter"], tags: ["Cube", "Matrix"],
  },
  {
    key: "yeelight-cube-panel", name: "Yeelight Cube Smart Lamp Panel", type: "Световой модуль", matter: true,
    short: "Куб с рассеянной световой поверхностью",
    detail: "Panel создаёт мягкую цветную поверхность и дополняет композиции Cube. Самостоятельное использование требует базового блока и питания семейства Cube.",
    specs: [["Семейство", "Cube"], ["Модуль", "Panel"], ["Базовый блок", "Нужен, комплектация уточняется"]],
    compat: ["Matter"], tags: ["Cube", "Panel"],
  },
  {
    key: "yeelight-cube-spot", name: "Yeelight Cube Smart Lamp Spot", type: "Световой модуль", matter: true,
    short: "Световой куб с направленным акцентным светом",
    detail: "Модуль Spot добавляет направленный свет в систему Cube. Подходит для подсветки деталей сетапа; базовый блок может продаваться отдельно.",
    specs: [["Семейство", "Cube"], ["Модуль", "Spot"], ["Базовый блок", "Нужен, комплектация уточняется"]],
    compat: ["Matter"], tags: ["Cube", "Spot"],
  },
  {
    key: "yeelight-w3-color", name: "Yeelight Smart LED Bulb W3 Multicolor", type: "Умная лампочка", chroma: true,
    short: "Цветная Wi-Fi-лампочка для обычного светильника",
    detail: "Лампочка W3 меняет яркость и цвет, превращая подходящий светильник в управляемый источник света. Игровая интеграция предусмотрена через Yeelight Station.",
    specs: [["Серия", "W3 Multicolor"], ["Свечение", "Белое и цветное"]], compat: ["Razer Chroma"], tags: ["W3", "RGB"],
    url: "https://en.yeelight.com/yeelight-station/yeelight-station-faq/",
  },
  {
    key: "yeelight-w3-dimmable", name: "Yeelight Smart LED Bulb W3 Dimmable", type: "Умная лампочка",
    short: "Белая умная лампочка с регулировкой яркости",
    detail: "Модель W3 Dimmable предназначена для белого освещения и регулировки яркости. Не является RGB-лампочкой; цоколь и региональную версию уточняем при подборе.",
    specs: [["Серия", "W3 Dimmable"], ["Свечение", "Белое, без RGB"]], tags: ["W3", "белый свет"],
    url: "https://en.yeelight.com/yeelight-station/yeelight-station-faq/",
  },
  {
    key: "yeelight-d2", name: "Yeelight Smart Lamp D2", type: "Настольная лампа", chroma: true,
    short: "Компактная лампа для фонового света и ночника",
    detail: "Прикроватная лампа D2 для мягкого декоративного света. В списке поддерживаемых устройств Yeelight Station предусмотрена синхронизация с совместимыми игровыми платформами.",
    specs: [["Серия", "D2"], ["Применение", "Ночник и декоративное освещение"]], compat: ["Razer Chroma"], tags: ["D2"],
    url: "https://en.yeelight.com/yeelight-station/yeelight-station-faq/",
  },
]);

const yandex = productsFor({
  brand: "Яндекс", categoryId: "yandex", url: "https://alice.yandex.ru/store", compat: ["Алиса", "Дом с Алисой"],
  notice: "Для Zigbee-аксессуаров нужен Хаб Яндекса или Станция с Zigbee. Возможности музыкальных сервисов могут требовать отдельную подписку.",
}, [
  {
    key: "yandex-station-3", name: "Яндекс Станция 3 с Алисой", sku: "YNDX-00060", type: "Умная колонка",
    short: "Домашняя Станция с Алисой и атмосферной подсветкой",
    detail: "Колонка для музыки, голосовых команд и сценариев умного дома. Подходит в качестве центрального устройства комнаты с управляемым освещением.",
    specs: [["Ассистент", "Алиса"], ["Серия", "Станция 3"]], url: "https://alice.yandex.ru/station-gen3",
  },
  {
    key: "yandex-mini-3", name: "Яндекс Станция Мини 3 с Алисой", sku: "YNDX-00027", type: "Умная колонка",
    short: "Компактная умная колонка, 12 Вт",
    detail: "Небольшая Станция для стола, тумбы или полки. Позволяет управлять совместимым умным светом голосом и запускать сценарии Дома с Алисой.",
    specs: [["Мощность звука", "12 Вт"], ["Ассистент", "Алиса"]],
  },
  {
    key: "yandex-mini-3-pro", name: "Яндекс Станция Мини 3 Про с Алисой", sku: "YNDX-00059", type: "Умная колонка",
    short: "Мини-колонка с Zigbee и звуком 18 Вт",
    detail: "Версия Мини 3 Про оснащена Zigbee для подключения совместимых датчиков и выключателей. Дополнительный аккумулятор и климатический модуль подбираются отдельно.",
    specs: [["Мощность звука", "18 Вт"], ["Умный дом", "Zigbee"]], tags: ["Zigbee"],
  },
  {
    key: "yandex-midi", name: "Яндекс Станция Миди с Алисой", sku: "YNDX-00054", type: "Умная колонка",
    short: "Станция среднего размера со встроенным Zigbee",
    detail: "Миди объединяет музыку и голосовое управление домашними устройствами. Встроенный Zigbee позволяет подключать совместимые устройства без отдельного Zigbee-хаба.",
    specs: [["Умный дом", "Zigbee"], ["Ассистент", "Алиса"]], tags: ["Zigbee"], url: "https://alice.yandex.ru/compare-stations",
  },
  {
    key: "yandex-duo-max", name: "Яндекс Станция Дуо Макс с Алисой", type: "Умная колонка с экраном",
    short: "Станция с сенсорным Full HD-экраном",
    detail: "Колонка с экраном для визуального управления, общения и домашнего мультимедиа. Станция поддерживает совместимые устройства умного дома и сценарии с Алисой.",
    specs: [["Экран", "Сенсорный, Full HD"], ["Умный дом", "Zigbee"]], tags: ["Zigbee", "экран"], url: "https://alice.yandex.ru/compare-stations",
  },
  {
    key: "yandex-light-2-clock", name: "Яндекс Станция Лайт 2 с часами", sku: "YNDX-00026", type: "Умная колонка",
    short: "Компактная Станция с Алисой, часами и звуком 6 Вт",
    detail: "Небольшая колонка с отображением времени для рабочего места или спальни. Для подключения Zigbee-аксессуаров используется отдельный совместимый хаб.",
    specs: [["Мощность звука", "6 Вт"], ["Часы", "Есть"]], tags: ["Лайт 2"],
  },
  {
    key: "yandex-light-2", name: "Яндекс Станция Лайт 2 без часов", sku: "YNDX-00028", type: "Умная колонка",
    short: "Базовая компактная колонка с Алисой, 6 Вт",
    detail: "Станция Лайт 2 без дисплея часов для голосовых команд, музыки и сценариев. Подходит для дополнительной комнаты или небольшого стола.",
    specs: [["Мощность звука", "6 Вт"], ["Часы", "Нет"]], tags: ["Лайт 2"],
  },
  {
    key: "yandex-hub", name: "Хаб Яндекса для устройств", type: "Хаб умного дома",
    short: "Подключение Zigbee-устройств и управление ИК-техникой",
    detail: "Хаб соединяет совместимые Zigbee-датчики, выключатели и ИК-технику с Домом с Алисой. Голосовые команды можно давать через подключённую Станцию.",
    specs: [["Связь с аксессуарами", "Zigbee, ИК"], ["Управление", "Дом с Алисой"]], tags: ["Zigbee", "ИК"], url: "https://alice.yandex.ru/smart-home/hub",
  },
  {
    key: "yandex-ambient-lamp", name: "Умная эмби-лампа Яндекса", type: "Настольная лампа",
    short: "Градиентное свечение, рассвет и закат с Алисой",
    detail: "Эмби-лампа поддерживает цветные сцены и регулировку белого света. Управление возможно касаниями, через приложение или голосом с помощью Станции.",
    specs: [["Подключение", "Wi-Fi 2,4 ГГц"], ["Световой поток", "До 220 лм"], ["Мощность", "До 15 Вт"], ["Размер", "110 × 110 × 171 мм"]],
    tags: ["ночник", "градиент"], url: "https://alice.yandex.ru/smart-home/smart-lamp",
  },
  {
    key: "yandex-strip-3m", name: "Умная светодиодная лента Яндекса, 3 м", type: "LED Strip", length: "3 м", matter: true,
    short: "RGB-лента с Matter и управлением через Алису",
    detail: "Лента с белым и цветным светом для мебели и ниш. Подключается через совместимую Станцию или Хаб по Matter; с фирменными удлинителями общая длина может достигать 10 м.",
    specs: [["Свечение", "Белое и цветное RGB, без адресных градиентов"], ["Ширина", "10 мм"], ["Питание ленты", "24 В"], ["Комплект", "Лента, контроллер, адаптер"]],
    compat: ["Matter"], tags: ["RGB", "LED"], url: "https://alice.yandex.ru/smart-home/lightstrip",
  },
  {
    key: "yandex-strip-extension", name: "Удлинитель светодиодной ленты Яндекса, 1 м", type: "Удлинитель ленты", length: "1 м",
    short: "Дополнительный метр для фирменной ленты Яндекса",
    detail: "Секция для увеличения длины ленты Яндекса до допустимых 10 м. Не работает самостоятельно: нужны базовая лента, контроллер и адаптер.",
    specs: [["Совместимость", "Светодиодная лента Яндекса"], ["Максимум системы", "10 м с базовой лентой"]],
    tags: ["LED", "аксессуар"], url: "https://alice.yandex.ru/smart-home/lightstrip",
  },
  {
    key: "yandex-matter-plug", name: "Умная розетка Яндекса с Matter", type: "Розетка", matter: true,
    short: "Управление питанием обычных приборов через Алису",
    detail: "Розетка позволяет включать и выключать подключённую технику в сценариях. Для интеграции по Matter нужен совместимый контроллер; допустимая нагрузка проверяется для поставляемой модели.",
    specs: [["Подключение", "Matter over Wi-Fi"], ["Функция", "Включение и выключение питания"]],
    compat: ["Matter"], tags: ["розетка"],
  },
  {
    key: "yandex-bulb-e27", name: "Умная лампочка Яндекса 3 E27", sku: "YNDX-00018", type: "Умная лампочка",
    short: "Цветная Wi-Fi-лампочка E27, 900 лм",
    detail: "Лампочка с регулировкой яркости, цвета и температуры белого света. Подключается к Дому с Алисой через Wi-Fi; отдельный Zigbee-хаб для этой модели не нужен.",
    specs: [["Цоколь", "E27"], ["Световой поток", "900 лм"], ["Белый свет", "1700-6500 K"], ["Мощность", "8 Вт"], ["Подключение", "Wi-Fi 2,4 ГГц"]],
    tags: ["E27", "RGB"], url: "https://alice.yandex.ru/support/ru/lamp/lamp2_E27",
  },
  {
    key: "yandex-bulb-e14", name: "Умная лампочка Яндекса 3 E14", sku: "YNDX-00017", type: "Умная лампочка",
    short: "Компактная RGB+W-лампочка E14, 430 лм",
    detail: "Цветная лампочка для светильников с малым цоколем E14. Управляется через Wi-Fi из приложения Дом с Алисой или голосовыми командами.",
    specs: [["Цоколь", "E14"], ["Световой поток", "430 лм"], ["Белый свет", "2700-6500 K"], ["Мощность", "4,8 Вт"], ["Подключение", "Wi-Fi 2,4 ГГц"]],
    tags: ["E14", "RGBW"], url: "https://alice.yandex.ru/support/ru/lamp/lamp3_E14",
  },
  {
    key: "yandex-bulb-gu10", name: "Умная лампочка Яндекса 3 GU10", sku: "YNDX-00019", type: "Умная лампочка",
    short: "Умная лампочка для светильников с цоколем GU10",
    detail: "Лампочка для направленного освещения с управлением через Дом с Алисой. Перед заменой необходимо проверить цоколь и габариты существующего светильника.",
    specs: [["Цоколь", "GU10"], ["Управление", "Дом с Алисой, голосовые команды"]],
    tags: ["GU10"], url: "https://alice.yandex.ru/support/ru/lamp/characteristics",
  },
  {
    key: "yandex-switch-one", name: "Проводной выключатель Яндекса, 1 клавиша", sku: "YNDX-00531", type: "Выключатель",
    short: "Умный Zigbee-выключатель для обычного освещения",
    detail: "Одна клавиша для управления подключённой линией света. Устанавливается в круглый подрозетник; схема подключения с нейтралью или без выбирается по инструкции и нагрузке.",
    specs: [["Клавиши", "1"], ["Протокол", "Zigbee"], ["Минимальная мощность лампы", "3 Вт"]], tags: ["Zigbee"],
    url: "https://alice.yandex.ru/support/ru/station/zigbee",
  },
  {
    key: "yandex-switch-two", name: "Проводной выключатель Яндекса, 2 клавиши", sku: "YNDX-00532", type: "Выключатель",
    short: "Двухклавишное управление светом с Алисой",
    detail: "Выключатель для двух групп освещения и автоматизации через Zigbee. Установку и соответствие проводки требованиям устройства должен проверить электрик.",
    specs: [["Клавиши", "2"], ["Протокол", "Zigbee"], ["Монтаж", "Круглый подрозетник"]], tags: ["Zigbee"],
    url: "https://alice.yandex.ru/support/ru/station/zigbee",
  },
  {
    key: "yandex-wireless-switch", name: "Беспроводной выключатель Яндекса, 1 клавиша", sku: "YNDX-00534", type: "Выключатель",
    short: "Кнопка для запуска сценариев без новой проводки",
    detail: "Беспроводная клавиша для управления устройствами и сценариями Дома с Алисой. Можно разместить возле кровати или рабочего места; требуется совместимый Zigbee-хаб.",
    specs: [["Клавиши", "1"], ["Протокол", "Zigbee"], ["Подключение к силовой проводке", "Не требуется"]], tags: ["Zigbee", "беспроводной"],
    url: "https://alice.yandex.ru/support/ru/station/zigbee",
  },
]);

const philips = productsFor({
  brand: "Philips Hue", categoryId: "philips", url: "https://www.philips-hue.com/en-gb/products/all-products", compat: ["Philips Hue"],
  notice: "Полные сценарии, удалённое управление и интеграции обычно требуют Hue Bridge. Синхронизация ТВ требует Hue Sync Box, а ПК - Hue Sync. Версию питания и вилки подбираем для вашей страны. Matter у устройств за мостом не означает прямое Matter-подключение каждого светильника.",
}, [
  {
    key: "hue-bridge", name: "Philips Hue Bridge", type: "Хаб умного дома",
    short: "Мост для управления системой освещения Philips Hue",
    detail: "Hue Bridge объединяет светильники и аксессуары Hue в одну систему. Подключается к домашней сети и открывает сценарии, управление вне дома и поддерживаемые интеграции.",
    specs: [["Назначение", "Управление экосистемой Hue"], ["Связь со светильниками", "Zigbee"]], tags: ["Bridge", "Zigbee"],
  },
  {
    key: "hue-play-bars", name: "Philips Hue Play Light Bar, набор 2 шт.", type: "Световые колонки",
    short: "Два цветных светильника для стены за монитором или ТВ",
    detail: "Пара Play Light Bar для создания отражённого света у экрана. Для синхронизации с изображением используются Hue Bridge и подходящий источник Hue Sync.",
    specs: [["Набор", "2 светильника"], ["Свечение", "Белое и цветное"]], tags: ["Play", "Hue Sync"],
  },
  {
    key: "hue-go", name: "Philips Hue Go", type: "Настольная лампа",
    short: "Переносной светильник для цветного атмосферного света",
    detail: "Компактный светильник Go для стола, полки и зоны отдыха. Возможности автономной работы зависят от поколения; нужную версию согласуем при подборе.",
    specs: [["Серия", "Go"], ["Свечение", "Белое и цветное"]], tags: ["Go", "переносной"],
  },
  {
    key: "hue-iris", name: "Philips Hue Iris", type: "Настольная лампа",
    short: "Декоративный светильник для мягкой подсветки стены",
    detail: "Iris создаёт отражённый свет на стене и мягкое свечение корпуса. Управление через Bluetooth доступно у соответствующей версии; Hue Bridge открывает дополнительные функции.",
    specs: [["Серия", "Iris"], ["Свечение", "RGBW"], ["Световой поток при 4000 K", "570 лм"]], tags: ["Iris", "RGBW"],
    url: "https://www.philips-hue.com/en-gb/p/hue-white-and-colour-ambiance-iris-table-lamp/8719514264465",
  },
  {
    key: "hue-signe-floor", name: "Philips Hue Signe Gradient Floor Lamp", type: "Торшер",
    short: "Напольная световая линия с цветными градиентами",
    detail: "Торшер Signe Gradient окрашивает стену несколькими цветами одновременно. Узкий вертикальный корпус подходит для фона игрового места и зоны отдыха.",
    specs: [["Серия", "Signe Gradient"], ["Белый свет", "2000-6500 K"], ["Монтаж", "Напольный"]], tags: ["Gradient", "Signe"],
    url: "https://www.philips-hue.com/en-gb/p/hue-white-and-colour-ambiance-signe-gradient-floor-lamp/8719514445291",
  },
  {
    key: "hue-signe-table", name: "Philips Hue Signe Gradient Table Lamp", type: "Настольная лампа",
    short: "Настольная версия Signe с градиентным светом",
    detail: "Вертикальный светильник для тумбы или стола. Несколько цветовых зон формируют мягкий градиент на стене; цвет корпуса и региональную версию уточняем при подборе.",
    specs: [["Серия", "Signe Gradient"], ["Монтаж", "Настольный"]], tags: ["Gradient", "Signe"],
    url: "https://www.philips-hue.com/en-gb/p/hue-white-and-colour-ambiance-signe-gradient-table-lamp/8718696176238",
  },
  {
    key: "hue-tv-55", name: "Philips Hue Play Gradient Lightstrip, ТВ 55 дюймов", type: "TV Backlight",
    short: "Градиентная подсветка для телевизоров 55-60 дюймов",
    detail: "Лента устанавливается за телевизором и отображает несколько цветов одновременно. Для синхронизации с ТВ необходимы Hue Bridge и Hue Sync Box.",
    specs: [["Диагональ", "55-60 дюймов"], ["Для синхронизации", "Hue Bridge + Hue Sync Box"]], tags: ["Play", "Gradient", "55"],
    url: "https://www.philips-hue.com/en-us/p/hue-white-and-color-ambiance-play-gradient-lightstrip-55-inch/046677560409",
  },
  {
    key: "hue-tv-65", name: "Philips Hue Play Gradient Lightstrip, ТВ 65 дюймов", type: "TV Backlight",
    short: "Градиентная лента для TV зоны с экраном 65 дюймов",
    detail: "Версия Play Gradient для телевизоров соответствующей диагонали. Переносит цвета HDMI-контента на стену при использовании Hue Bridge и Hue Sync Box.",
    specs: [["Расчётный размер", "ТВ 65 дюймов"], ["Для синхронизации", "Hue Bridge + Hue Sync Box"]], tags: ["Play", "Gradient", "65"],
    url: "https://www.philips-hue.com/en-us/explore-hue/blog/sync-with-tv",
  },
  {
    key: "hue-tv-75", name: "Philips Hue Play Gradient Lightstrip, ТВ 75 дюймов", type: "TV Backlight",
    short: "Подсветка больших экранов с градиентными зонами",
    detail: "Лента для большого телевизора создаёт цветовой фон вокруг экрана. Диагональ, крепления и набор синхронизации проверяем при проектировании TV зоны.",
    specs: [["Расчётный размер", "ТВ 75 дюймов"], ["Для синхронизации", "Hue Bridge + Hue Sync Box"]], tags: ["Play", "Gradient", "75"],
    url: "https://www.philips-hue.com/en-us/explore-hue/blog/sync-with-tv",
  },
  {
    key: "hue-pc-27", name: "Philips Hue Play Gradient Lightstrip PC, 24-27 дюймов", type: "Подсветка монитора",
    short: "Градиентная подсветка небольшого игрового монитора",
    detail: "Лента для задней поверхности монитора 24-27 дюймов. Для синхронизации с компьютером необходимы Hue Bridge и приложение Hue Sync для ПК.",
    specs: [["Монитор", "24-27 дюймов"], ["Для синхронизации", "Hue Bridge + Hue Sync для ПК"]], tags: ["Play", "Gradient", "gaming"],
    url: "https://www.philips-hue.com/en-us/p/lightstrips-play-gradient-lightstrip-for-pc/046677578299",
  },
  {
    key: "hue-pc-34", name: "Philips Hue Play Gradient Lightstrip PC, 32-34 дюйма", type: "Подсветка монитора",
    short: "Градиентная лента для большого монитора",
    detail: "Версия Play Gradient PC для экранов 32-34 дюйма. Размер и радиус корпуса проверяются до монтажа; цветовая синхронизация выполняется через Hue Sync и Hue Bridge.",
    specs: [["Монитор", "32-34 дюйма"], ["Для синхронизации", "Hue Bridge + Hue Sync для ПК"]], tags: ["Play", "Gradient", "gaming"],
  },
  {
    key: "hue-lightstrip-plus", name: "Philips Hue Lightstrip Plus, 2 м", type: "LED Strip", length: "2 м",
    short: "Белая и цветная умная лента для интерьера",
    detail: "Базовый набор для контурной подсветки мебели и ниш. Lightstrip Plus отображает один выбранный цвет по всей длине, в отличие от Gradient-серии.",
    specs: [["Свечение", "Белое и цветное, без градиента"], ["Тип комплекта", "Базовый набор"]], tags: ["LED", "Plus"],
  },
  {
    key: "hue-gradient-2m", name: "Philips Hue Ambiance Gradient Lightstrip, 2 м", type: "LED Strip", length: "2 м",
    short: "Интерьерная лента с несколькими цветами одновременно",
    detail: "Градиентная лента для отражённого освещения и световых акцентов. Совместимые удлинители подбираются в той же серии; набор питания проверяется по комплектации.",
    specs: [["Свечение", "Градиентное, белое и цветное"], ["Тип комплекта", "Базовый набор"]], tags: ["Gradient", "LED"],
  },
  {
    key: "hue-sync-8k", name: "Philips Hue Play HDMI Sync Box 8K", type: "HDMI-синхронизация",
    short: "Синхронизация светильников Hue с HDMI-контентом",
    detail: "Sync Box анализирует HDMI-сигнал и управляет совместимыми цветными светильниками Hue через мост. Для работы требуется Hue Bridge; не создаёт подсветку самостоятельно.",
    specs: [["Видеосигнал", "До 8K 60 Гц / 4K 120 Гц"], ["HDMI", "2.1"], ["Дополнительно", "Нужны Hue Bridge и светильники"]], tags: ["HDMI", "8K", "Play"],
    url: "https://www.philips-hue.com/en-us/explore-hue/blog/sync-with-tv",
  },
  {
    key: "hue-a67-color", name: "Philips Hue White and Colour Ambiance A67 E27", type: "Умная лампочка",
    short: "Цветная лампочка E27 со световым потоком до 1600 лм",
    detail: "Яркая лампочка A67 для белого и цветного света. Сценарии и интеграции настраиваются в экосистеме Hue; перед заменой проверьте габариты плафона.",
    specs: [["Цоколь", "E27"], ["Форма", "A67"], ["Световой поток при 4000 K", "1600 лм"], ["Питание", "220-240 В"]], tags: ["E27", "A67"],
    url: "https://www.philips-hue.com/en-gb/p/hue-white-and-colour-ambiance-a67-e27-smart-bulb-1600/8720169364226",
  },
  {
    key: "hue-ellipse", name: "Philips Hue Lightguide Ellipse E27", type: "Умная лампочка",
    short: "Декоративная лампочка из стекла с цветным светом",
    detail: "Крупная декоративная лампочка Ellipse с внутренней световой трубкой. Предназначена для светильников, в которых лампа остаётся видимым элементом интерьера.",
    specs: [["Цоколь", "E27"], ["Световой поток при 2700 K", "500 лм"], ["Диаметр", "190 мм"], ["Питание", "220-240 В"]], tags: ["E27", "Lightguide"],
    url: "https://www.philips-hue.com/en-gb/p/hue-white-and-colour-ambiance-ellipse-e27-smart-bulb/8719514419278",
  },
]);

const arlightNotice = "Лента поставляется без умного контроллера. Питание, охлаждение и контроллер подбираются по нагрузке. Управление Алисой возможно только с отдельно подобранным совместимым контроллером, сама лента голосовые команды не принимает.";

function tape(key: string, name: string, sku: string, category: "LED Strip" | "COB Strip", light: string, power: string, width: string, protection = "IP20"): Listing {
  return {
    key, name, sku, type: category, length: "5 м",
    short: `${category === "COB Strip" ? "Сплошное COB-свечение" : "SMD-лента"}, 24 В, ${light}, ${protection}`,
    detail: `${name}. Подходит для архитектурной и мебельной подсветки. Плата шириной ${width}, мощность ${power}. Класс защиты ${protection}${protection === "IP20" ? " предусматривает установку в сухом помещении" : " относится к защищённой световой части"}.`,
    specs: [["Питание", "24 В"], ["Мощность на метр", power], ["Цвет / температура", light], ["Ширина платы", width], ["Защита", protection]],
    tags: [category === "COB Strip" ? "COB" : "SMD", "LED", "лента", "24V", light, protection],
    url: `https://arlight.ru/catalog/product/${sku.replace(/\((\d+)\)/, "-$1")}/`,
  };
}

const led = productsFor({ brand: "Arlight", categoryId: "led-strips", url: "https://arlight.ru/catalog/a120-5mm/", compat: [], notice: arlightNotice }, [
  tape("arlight-smd-3000", "Arlight RT-A120-5mm Warm3000, 24 В", "024105(2)", "LED Strip", "3000 K", "9,6 Вт/м", "5 мм"),
  tape("arlight-smd-4000", "Arlight RT-A120-5mm Day4000, 24 В", "015648(2)", "LED Strip", "4000 K", "9,6 Вт/м", "5 мм"),
  tape("arlight-smd-6000", "Arlight RT-A120-5mm White6000, 24 В", "015651(2)", "LED Strip", "6000 K", "9,6 Вт/м", "5 мм"),
  tape("arlight-smd-wide-4000", "Arlight RT-A120-8mm Day4000, 14,4 Вт/м", "015698(2)", "LED Strip", "4000 K", "14,4 Вт/м", "8 мм"),
  tape("arlight-smd-rgb", "Arlight RT-A120-8mm RGB, 24 В, IP20", "042905", "LED Strip", "RGB", "12 Вт/м", "8 мм"),
  tape("arlight-smd-rgb-ip65", "Arlight RTW-SE-A120-8mm RGB, 24 В, IP65", "042906", "LED Strip", "RGB", "12 Вт/м", "8 мм", "IP65"),
]);

const cob = productsFor({ brand: "Arlight", categoryId: "cob-strips", url: "https://arlight.ru/catalog/product/038803/", compat: [], notice: arlightNotice }, [
  tape("arlight-cob-2700", "Arlight COB-X420-4mm Warm2700, 24 В", "038801", "COB Strip", "2700 K", "10 Вт/м", "4 мм"),
  tape("arlight-cob-3000", "Arlight COB-X420-4mm Warm3000, 24 В", "040901", "COB Strip", "3000 K", "10 Вт/м", "4 мм"),
  tape("arlight-cob-4000", "Arlight COB-X420-4mm Day4000, 24 В", "040900", "COB Strip", "4000 K", "10 Вт/м", "4 мм"),
  tape("arlight-cob-6000", "Arlight COB-X420-4mm White6000, 24 В", "038803", "COB Strip", "6000 K", "10 Вт/м", "4 мм"),
  tape("arlight-cob-freecut", "Arlight COB-X544-8mm Warm3500 FreeCut", "043415", "COB Strip", "3500 K", "11 Вт/м", "8 мм"),
  tape("arlight-cob-mix", "Arlight COB-X640-10mm White-MIX, 24 В", "039740", "COB Strip", "2700-6000 K, MIX", "23 Вт/м", "10 мм"),
]);

function profile(key: string, name: string, sku: string, coating: string, detail: string): Listing {
  return {
    key, name, sku, type: "Светодиодный профиль", length: "2 м",
    short: `Алюминиевый профиль, 2 м, ${coating.toLowerCase()}`,
    detail,
    specs: [["Материал", "Алюминий"], ["Покрытие", coating], ["Рассеиватель и заглушки", "Подбираются отдельно"]],
    tags: ["профиль", "LED", "алюминий", "рассеиватель", coating],
    url: `https://arlight.ru/catalog/product/${sku}/`,
  };
}

const profiles = productsFor({
  brand: "Arlight", categoryId: "led-profiles", url: "https://arlight.ru/catalog/alyuminievye-profili-390/", compat: [],
  notice: "Профиль не является источником света. Лента, рассеиватель, заглушки и крепления подбираются отдельно с учётом размеров и допустимой мощности.",
}, [
  profile("arlight-pds-s", "Arlight PDS-S-2000", "012094", "Серебристый", "Накладной профиль для контурной подсветки. Габариты 2000 × 16,2 × 12 мм, площадка для ленты шириной до 11,2 мм."),
  profile("arlight-mic-m", "Arlight MIC-M-2000", "044530", "Серебристый", "Компактный алюминиевый профиль семейства MIC для аккуратной установки светодиодной ленты в интерьере и мебели."),
  profile("arlight-mic-black", "Arlight MIC-M-2000 ANOD BLACK", "044540", "Чёрный анодированный", "Чёрный профиль MIC-M для тёмных интерьеров и игровых сетапов. Рассеиватель и комплект креплений выбираются по месту установки."),
  profile("arlight-mic-white", "Arlight MIC-M-2000 WHITE", "044543", "Белый", "Белый профиль MIC-M для светлой мебели и потолочных акцентов. Подходит для монтажа совместимой по ширине светодиодной ленты."),
  profile("arlight-mic-h", "Arlight MIC-H-2000 ANOD", "026458", "Анодированный", "Универсальный профиль MIC-H для контурной подсветки. Алюминиевый корпус обеспечивает конструктивную основу для ленты и экрана."),
  profile("arlight-mic-fs", "Arlight MIC-FS-2000 ANOD BLACK", "040019", "Чёрный анодированный", "Профиль серии MIC-FS для встраивания световой линии в мебельную или интерьерную конструкцию. Способ установки согласуется по чертежу профиля."),
]);

export const EXTRA_PRODUCTS: Product[] = [...govee, ...yeelight, ...yandex, ...philips, ...led, ...cob, ...profiles];

export const CATALOG_ADDITION_COUNTS = {
  govee: govee.length,
  yeelight: yeelight.length,
  yandex: yandex.length,
  philips: philips.length,
  led: led.length,
  cob: cob.length,
  profiles: profiles.length,
  total: EXTRA_PRODUCTS.length,
};

interface CatalogSnapshot {
  products: Product[];
  categories: Category[];
  catalogUpdates?: string[];
}

// An update runs once: edits, hidden items and subsequent deletions are preserved.
export function extendCatalog<T extends CatalogSnapshot>(snapshot: T): T {
  if (snapshot.catalogUpdates?.includes(CATALOG_UPDATE_ID)) return snapshot;

  const ids = new Set(snapshot.products.map((item) => item.id));
  const names = new Set(snapshot.products.map((item) => item.name.trim().toLowerCase()));
  const skus = new Set(snapshot.products.filter((item) => item.sku).map((item) => `${item.brand.toLowerCase()}:${item.sku.toUpperCase()}`));
  const products = [...snapshot.products];

  for (const product of EXTRA_PRODUCTS) {
    const skuKey = `${product.brand.toLowerCase()}:${product.sku.toUpperCase()}`;
    if (ids.has(product.id) || names.has(product.name.trim().toLowerCase()) || (product.sku && skus.has(skuKey))) continue;
    products.push(product);
    ids.add(product.id);
    names.add(product.name.trim().toLowerCase());
    if (product.sku) skus.add(skuKey);
  }

  const categories = [...snapshot.categories];
  let order = Math.max(0, ...categories.map((item) => item.order));
  for (const category of EXTRA_CATEGORIES) {
    if (!categories.some((item) => item.id === category.id)) categories.push({ ...category, order: ++order });
  }

  return {
    ...snapshot,
    products,
    categories,
    catalogUpdates: [...(snapshot.catalogUpdates || []), CATALOG_UPDATE_ID],
  };
}