import { jsPDF } from "jspdf";
import { PDF_FONT_BOLD_B64, PDF_FONT_REGULAR_B64 } from "../assets/pdfFonts";
import { KP_LOGO_B64, KP_LOGO_RATIO } from "../assets/logoKp";
import { CONFIG } from "../config";
import type { EstimateSnapshot } from "./estimate";
import { formatLocation } from "../locationStore";
import type { Product } from "../store";

/*
 * Генератор коммерческого предложения (PDF) по предварительному расчёту
 * калькулятора. Разделы: 01 Проектирование, 02 Оборудование (с брендовыми
 * плашками и фото товаров), 03 Монтаж, 04 Настройка и пусконаладка.
 * Кириллица поддерживается встроенными шрифтами (subset DejaVu Sans).
 */

type RGB = [number, number, number];

const C = {
  ink: [27, 37, 48] as RGB,        // основной текст
  muted: [90, 104, 117] as RGB,    // второстепенный текст
  line: [221, 228, 234] as RGB,    // линии таблиц
  zebra: [246, 249, 251] as RGB,   // чередование строк
  dark: [8, 13, 18] as RGB,        // шапка КП
  neon: [145, 239, 77] as RGB,     // фирменный акцент
  neonDark: [62, 122, 24] as RGB,  // текст на неоне
  headerBg: [240, 244, 247] as RGB,
};

const BRAND_COLORS: { match: string[]; color: RGB }[] = [
  { match: ["govee"], color: [255, 92, 51] },
  { match: ["yeelight"], color: [232, 166, 0] },
  { match: ["philips", "hue"], color: [0, 94, 184] },
  { match: ["arlight", "ar"], color: [201, 34, 56] },
  { match: ["яндекс", "yandex"], color: [252, 63, 29] },
  { match: ["xiaomi"], color: [255, 105, 16] },
  { match: ["lifecell", "life"], color: [0, 170, 130] },
];
const DEFAULT_BRAND_COLOR: RGB = [46, 58, 70];

const brandColor = (brand: string): RGB => {
  const lower = brand.toLowerCase();
  for (const entry of BRAND_COLORS) if (entry.match.some((m) => lower.includes(m))) return entry.color;
  return DEFAULT_BRAND_COLOR;
};

export interface ProposalMeta {
  clientName: string;
  contact: string;
  comment: string;
  designIncludes: string[];
  designDuration: string;
  products: Map<string, Product>;
}

const money = (value: number | null) =>
  value === null ? "по запросу" : `${value.toLocaleString("ru-RU", { maximumFractionDigits: 2 })} ₽`;
const qtyText = (value: number | null, unit: string) =>
  value === null ? "—" : `${value.toLocaleString("ru-RU", { maximumFractionDigits: 2 })} ${unit}`;

async function fetchImageThumb(src: string): Promise<string | null> {
  try {
    if (/\.(svg)(\?|$)/i.test(src)) return null;
    const url = src.startsWith("data:") ? src : src;
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = "anonymous";
      const timer = setTimeout(() => reject(new Error("timeout")), 3500);
      el.onload = () => { clearTimeout(timer); resolve(el); };
      el.onerror = () => { clearTimeout(timer); reject(new Error("load")); };
      el.src = url;
    });
    const size = 120;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size, size);
    const ratio = Math.min(size / img.width, size / img.height);
    const w = img.width * ratio;
    const h = img.height * ratio;
    ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
    return canvas.toDataURL("image/jpeg", 0.82);
  } catch {
    return null;
  }
}

export async function buildProposalPdf(estimate: EstimateSnapshot, meta: ProposalMeta): Promise<jsPDF> {
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const W = 210;
  const M = 14; // поля
  const CONTENT_W = W - M * 2;

  // --- шрифты с кириллицей ---
  doc.addFileToVFS("GSetupR.ttf", PDF_FONT_REGULAR_B64);
  doc.addFont("GSetupR.ttf", "GSetup", "normal");
  doc.addFileToVFS("GSetupB.ttf", PDF_FONT_BOLD_B64);
  doc.addFont("GSetupB.ttf", "GSetup", "bold");

  let y = 0;

  const setFont = (style: "normal" | "bold", size: number, color: RGB = C.ink) => {
    doc.setFont("GSetup", style);
    doc.setFontSize(size);
    doc.setTextColor(color[0], color[1], color[2]);
  };

  const ensure = (needed: number) => {
    if (y + needed <= 279) return;
    doc.addPage();
    y = 18;
  };

  const text = (value: string, x: number, yy: number, opts?: { align?: "left" | "center" | "right"; maxWidth?: number }) => {
    doc.text(value, x, yy, { align: opts?.align || "left", maxWidth: opts?.maxWidth });
  };

  // ================= ШАПКА =================
  doc.setFillColor(C.dark[0], C.dark[1], C.dark[2]);
  doc.rect(0, 0, W, 40, "F");
  doc.setFillColor(C.neon[0], C.neon[1], C.neon[2]);
  doc.rect(0, 40, W, 1.2, "F");

  // Логотип «Gaming Setup» (белый + неон, прозрачный фон) — фирменный блок слева в шапке.
  // Логотип — горизонтальный леттермарк (~6.57:1), задаём ширину, высота считается по пропорции.
  const logoW = 52;
  const logoH = logoW / KP_LOGO_RATIO; // ≈ 7.9 мм
  doc.addImage(`data:image/png;base64,${KP_LOGO_B64}`, "PNG", M, 13, logoW, logoH);
  setFont("normal", 6.8, [156, 168, 178]);
  text("ИГРОВЫЕ ПРОСТРАНСТВА · СВЕТ · ТЕХНИКА · МОНТАЖ", M + 0.2, 26);

  setFont("bold", 12.5, [255, 255, 255]);
  text("КОММЕРЧЕСКОЕ ПРЕДЛОЖЕНИЕ", W - M, 17, { align: "right" });
  const now = new Date();
  const dateStr = now.toLocaleDateString("ru-RU", { day: "2-digit", month: "long", year: "numeric" });
  const kpNumber = `KP-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}-${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}`;
  setFont("normal", 8, C.neon);
  text(`№ ${kpNumber} от ${dateStr}`, W - M, 23.5, { align: "right" });
  setFont("normal", 7.2, [156, 168, 178]);
  text("Предварительный расчёт стоимости оснащения и монтажа", W - M, 30, { align: "right" });

  // ================= ДАННЫЕ ЗАКАЗЧИКА =================
  y = 47;
  doc.setFillColor(C.headerBg[0], C.headerBg[1], C.headerBg[2]);
  doc.roundedRect(M, y, CONTENT_W, 26, 2, 2, "F");
  setFont("bold", 8.6, C.ink);
  text("ПРЕДВАРИТЕЛЬНЫЙ РАСЧЁТ ОСНАЩЕНИЯ ИГРОВОГО ПРОСТРАНСТВА", M + 5, y + 6.5);
  setFont("normal", 8, C.muted);
  const col2 = M + CONTENT_W / 2 + 4;
  text(`Заказчик: ${meta.clientName || "—"}`, M + 5, y + 13, { maxWidth: CONTENT_W / 2 - 10 });
  text(`Контакт: ${meta.contact || "—"}`, col2, y + 13, { maxWidth: CONTENT_W / 2 - 10 });
  text(`Объект: ${estimate.location ? formatLocation(estimate.location) : "—"}`, M + 5, y + 19.5, { maxWidth: CONTENT_W / 2 - 10 });
  text(`Площадь помещения: ${estimate.area.toLocaleString("ru-RU")} м²`, col2, y + 19.5);
  y += 33;

  setFont("normal", 7.6, C.muted);
  doc.text(
    "Ниже — предварительная смета: проектирование световой схемы, оборудование из каталога, монтажные работы и пусконаладка. Итоговая стоимость фиксируется после бесплатного замера.",
    M,
    y,
    { maxWidth: CONTENT_W, lineHeightFactor: 1.35 },
  );
  y += 16;

  // ================= ХЕЛПЕРЫ СЕКЦИЙ =================
  const sectionHeader = (num: string, title: string, subtitle?: string) => {
    ensure(20);
    doc.setFillColor(C.neon[0], C.neon[1], C.neon[2]);
    doc.roundedRect(M, y - 4.6, 9.5, 7.4, 1.4, 1.4, "F");
    setFont("bold", 9.5, C.neonDark);
    text(num, M + 4.75, y + 0.6, { align: "center" });
    setFont("bold", 11.5, C.ink);
    text(title.toUpperCase(), M + 12.5, y + 0.8);
    if (subtitle) {
      setFont("normal", 7.2, C.muted);
      text(subtitle, W - M, y + 0.6, { align: "right" });
    }
    doc.setDrawColor(C.line[0], C.line[1], C.line[2]);
    doc.setLineWidth(0.35);
    doc.line(M, y + 3.6, W - M, y + 3.6);
    y += 10;
  };

  const bulletList = (items: string[], x: number, width: number, size = 7.6) => {
    doc.setLineWidth(0);
    for (const item of items) {
      const lines = doc.splitTextToSize(item, width - 5) as string[];
      ensure(lines.length * 3.6 + 1.5);
      setFont("normal", size, C.muted);
      doc.setFillColor(C.neon[0], C.neon[1], C.neon[2]);
      doc.circle(x + 1.1, y - 1.1, 0.75, "F");
      setFont("normal", size, C.ink);
      doc.text(lines, x + 4, y, { lineHeightFactor: 1.3 });
      y += lines.length * 3.6 + 1.4;
    }
  };

  // ================= 01 ПРОЕКТИРОВАНИЕ =================
  sectionHeader("01", "Проектирование", estimate.design.rate || undefined);
  const tierBox = () => {
    ensure(14);
    doc.setDrawColor(C.line[0], C.line[1], C.line[2]);
    doc.setLineWidth(0.35);
    doc.roundedRect(M, y - 4.5, CONTENT_W, 11, 1.6, 1.6, "S");
    setFont("bold", 8.8, C.ink);
    text(estimate.design.name, M + 4, y + 0.4);
    if (meta.designDuration) {
      setFont("normal", 7, C.muted);
      text(`Срок: ${meta.designDuration}`, M + 4, y + 4.8);
    }
    setFont("bold", 10.5, C.neonDark);
    text(money(estimate.design.total), W - M - 4, y + 1.6, { align: "right" });
    y += 13;
    if (meta.designIncludes.length) {
      bulletList(meta.designIncludes.slice(0, 6), M + 2, CONTENT_W - 6);
      y += 2;
    }
  };
  if (estimate.design.id) tierBox();
  else {
    ensure(10);
    setFont("normal", 7.8, C.muted);
    text("Проектирование не выбрано — расчёт выполнен по оборудованию и монтажу.", M + 2, y);
    y += 9;
  }

  // ================= 02 ОБОРУДОВАНИЕ =================
  sectionHeader("02", "Оборудование", `${estimate.equipment.length} поз.`);
  const thumbCache = new Map<string, string | null>();
  for (const item of estimate.equipment) {
    const product = meta.products.get(item.productId);
    if (product?.images[0] && !thumbCache.has(item.productId)) {
      thumbCache.set(item.productId, await fetchImageThumb(product.images[0]));
    }
  }

  const eqRowH = 15;
  // Заголовок таблицы. Колонки разведены так, чтобы «КОЛ-ВО» и «ЦЕНА»
  // не пересекались даже при длинных ценах («125 000 ₽», «по запросу»).
  const eqCols = { img: M + 1.5, name: M + 22, sku: W - M - 84, qty: W - M - 56, price: W - M - 28, total: W - M - 1.5 };
  const drawEqHead = () => {
    doc.setFillColor(C.headerBg[0], C.headerBg[1], C.headerBg[2]);
    doc.roundedRect(M, y - 4.4, CONTENT_W, 6.4, 1.2, 1.2, "F");
    setFont("bold", 6.6, C.muted);
    text("ТОВАР", eqCols.name, y);
    text("АРТ.", eqCols.sku, y);
    text("КОЛ-ВО", eqCols.qty, y, { align: "center" });
    text("ЦЕНА", eqCols.price, y, { align: "right" });
    text("СУММА", eqCols.total, y, { align: "right" });
    y += 8.4;
  };
  ensure(eqRowH + 12);
  drawEqHead();

  estimate.equipment.forEach((item, idx) => {
    ensure(eqRowH);
    if (idx % 2 === 1) {
      doc.setFillColor(C.zebra[0], C.zebra[1], C.zebra[2]);
      doc.rect(M, y - 5, CONTENT_W, eqRowH - 1.4, "F");
    }
    const product = meta.products.get(item.productId);
    const brand = product?.brand || "";
    const thumb = thumbCache.get(item.productId) || null;

    if (thumb) {
      try { doc.addImage(thumb, "JPEG", eqCols.img, y - 4, 11, 11); } catch { /* нет изображения */ }
    } else {
      const bc = brandColor(brand);
      doc.setFillColor(bc[0], bc[1], bc[2]);
      doc.roundedRect(eqCols.img, y - 4, 18, 11, 1.6, 1.6, "F");
      setFont("bold", 6, [255, 255, 255]);
      doc.text((brand || "EQ").slice(0, 9).toUpperCase(), eqCols.img + 9, y + 2.4, { align: "center" });
    }

    setFont("normal", 7.6, C.ink);
    const nameLines = doc.splitTextToSize(item.name, 72) as string[];
    doc.text(nameLines.slice(0, 2), eqCols.name, y - 0.6, { lineHeightFactor: 1.25 });
    setFont("normal", 6.8, C.muted);
    text(item.sku || "—", eqCols.sku, y, { maxWidth: 18 });
    setFont("normal", 7.6, C.ink);
    text(String(item.quantity), eqCols.qty, y, { align: "center" });
    setFont("normal", 7.6, item.unitPrice === null ? C.muted : C.ink);
    text(money(item.unitPrice), eqCols.price, y, { align: "right" });
    setFont("bold", 7.6, item.total === null ? C.muted : C.ink);
    text(money(item.total), eqCols.total, y, { align: "right" });
    y += eqRowH - 1.4;
  });

  ensure(10);
  doc.setDrawColor(C.line[0], C.line[1], C.line[2]);
  doc.setLineWidth(0.35);
  doc.line(M, y - 3, W - M, y - 3);
  setFont("normal", 7.8, C.muted);
  text("Оборудование с указанной ценой", M + 2, y + 1.5);
  setFont("bold", 9, C.ink);
  text(money(estimate.totals.equipment), W - M - 2, y + 1.5, { align: "right" });
  y += 6.5;
  if (estimate.totals.equipmentOnRequest > 0) {
    setFont("normal", 6.8, C.muted);
    text(`Ещё ${estimate.totals.equipmentOnRequest} поз. — цена по запросу, включены в смету отдельной строкой.`, M + 2, y);
    y += 5;
  }
  y += 6;

  // ================= 03 МОНТАЖ =================
  sectionHeader("03", "Монтаж и установка", "по нормативам GSETUP");
  const mntRows = estimate.mounting.filter((row) => row.included && row.serviceId);
  const mntCols = { name: M + 2, qty: W - M - 62, rate: W - M - 34, total: W - M - 1.5 };

  if (mntRows.length) {
    ensure(14);
    setFont("bold", 6.6, C.muted);
    text("РАБОТА", mntCols.name, y - 3);
    text("ОБЪЁМ", mntCols.qty, y - 3, { align: "right" });
    text("СТАВКА", mntCols.rate, y - 3, { align: "right" });
    text("СУММА", mntCols.total, y - 3, { align: "right" });
    y += 2;
    for (const row of mntRows) {
      ensure(9);
      const lines = doc.splitTextToSize(row.serviceName, 96) as string[];
      setFont("normal", 7.5, C.ink);
      doc.text(lines.slice(0, 2), mntCols.name, y, { lineHeightFactor: 1.25 });
      const ref = meta.products.get(row.productId);
      if (ref && lines.length === 1) {
        setFont("normal", 6.4, C.muted);
        text(`Объект: ${ref.name.slice(0, 46)}`, mntCols.name, y + 3.6, { maxWidth: 100 });
      }
      setFont("normal", 7.4, C.muted);
      text(qtyText(row.quantity, row.unit), mntCols.qty, y, { align: "right" });
      text(money(row.rate), mntCols.rate, y, { align: "right" });
      setFont("bold", 7.4, row.total === null ? C.muted : C.ink);
      text(money(row.total), mntCols.total, y, { align: "right" });
      y += lines.length === 1 ? 8.6 : 11.4;
    }
  } else {
    ensure(8);
    setFont("normal", 7.6, C.muted);
    text("Монтажные работы не выбраны.", M + 2, y);
    y += 7;
  }

  if (estimate.extraServices.length) {
    ensure(8);
    setFont("bold", 7.6, C.ink);
    text("Дополнительные работы", M + 2, y);
    y += 6;
    for (const extra of estimate.extraServices) {
      ensure(7);
      setFont("normal", 7.5, C.ink);
      text(extra.name, mntCols.name, y, { maxWidth: 128 });
      setFont("bold", 7.4, C.ink);
      text(money(extra.total), mntCols.total, y, { align: "right" });
      y += 6.4;
    }
  }

  ensure(10);
  doc.setDrawColor(C.line[0], C.line[1], C.line[2]);
  doc.line(M, y - 3, W - M, y - 3);
  setFont("normal", 7.8, C.muted);
  text("Монтаж и дополнительные работы", M + 2, y + 1.5);
  setFont("bold", 9, C.ink);
  text(money(estimate.totals.mounting), W - M - 2, y + 1.5, { align: "right" });
  y += 8;
  if (estimate.totals.mountingOnRequest > 0) {
    setFont("normal", 6.8, C.muted);
    text(`У ${estimate.totals.mountingOnRequest} поз. уточняются метраж или тариф — сумма подтверждается после замера.`, M + 2, y);
    y += 6;
  }
  y += 4;

  // ================= 04 НАСТРОЙКА И ПУСКОНАЛАДКА =================
  sectionHeader("04", "Настройка и пусконаладка", "входит в стоимость монтажа");
  bulletList(
    [
      "Подключение и сборка световых линий: контроллеры, блоки питания с запасом 30%.",
      "Привязка подсветки к Яндекс Станции и голосовым сценариям Алисы.",
      "Калибровка камер ТВ-подсветки и синхронизация с экраном.",
      "Программирование базовых сцен: «Игры», «Кино», «Работа», «Отдых», «Ночной режим».",
      "Обучение управлению из приложения Govee, гарантия и поддержка 2 года.",
    ],
    M + 2,
    CONTENT_W - 6,
  );
  y += 4;

  // ================= ИТОГО =================
  ensure(42);
  const totalBoxH = 34;
  doc.setFillColor(C.dark[0], C.dark[1], C.dark[2]);
  doc.roundedRect(M, y, CONTENT_W, totalBoxH, 2.4, 2.4, "F");
  let ty = y + 8;
  setFont("normal", 8, [168, 180, 190]);
  text("Проектирование", M + 6, ty);
  setFont("bold", 8.4, [255, 255, 255]);
  text(money(estimate.design.total), W - M - 6, ty, { align: "right" });
  ty += 6.4;
  setFont("normal", 8, [168, 180, 190]);
  text("Оборудование", M + 6, ty);
  setFont("bold", 8.4, [255, 255, 255]);
  text(money(estimate.totals.equipment), W - M - 6, ty, { align: "right" });
  ty += 6.4;
  setFont("normal", 8, [168, 180, 190]);
  text("Монтаж, настройка и доп. работы", M + 6, ty);
  setFont("bold", 8.4, [255, 255, 255]);
  text(money(estimate.totals.mounting), W - M - 6, ty, { align: "right" });
  ty += 4;
  doc.setDrawColor(50, 62, 72);
  doc.setLineWidth(0.4);
  doc.line(M + 5, ty, W - M - 5, ty);
  ty += 6.6;
  setFont("bold", 10.5, [255, 255, 255]);
  text(estimate.totals.requiresQuote ? "РАССЧИТАННАЯ ЧАСТЬ" : "ИТОГО ПРЕДВАРИТЕЛЬНО", M + 6, ty);
  doc.setFillColor(C.neon[0], C.neon[1], C.neon[2]);
  doc.roundedRect(W - M - 42, ty - 5.4, 36, 8.2, 1.8, 1.8, "F");
  setFont("bold", 10.5, C.neonDark);
  text(money(estimate.totals.knownTotal), W - M - 24, ty + 0.8, { align: "center" });
  y += totalBoxH + 5;

  if (estimate.totals.requiresQuote) {
    setFont("normal", 6.9, C.muted);
    const note = "В итог не входят позиции с ценой «по запросу» и работы с неуточнённым метражом — они войдут в смету после замера.";
    const lines = doc.splitTextToSize(note, CONTENT_W) as string[];
    doc.text(lines, M, y, { lineHeightFactor: 1.3 });
    y += lines.length * 3.4 + 2;
  }

  // Комментарий клиента
  if (meta.comment.trim()) {
    ensure(14);
    setFont("bold", 7.8, C.ink);
    text("Комментарий к заявке", M, y);
    y += 5;
    setFont("normal", 7.4, C.muted);
    const lines = doc.splitTextToSize(meta.comment.trim(), CONTENT_W) as string[];
    ensure(lines.length * 3.4 + 2);
    doc.text(lines.slice(0, 8), M, y, { lineHeightFactor: 1.3 });
    y += Math.min(lines.length, 8) * 3.4 + 3;
  }

  // Условия
  ensure(20);
  doc.setDrawColor(C.line[0], C.line[1], C.line[2]);
  doc.setLineWidth(0.35);
  doc.line(M, y - 2, W - M, y - 2);
  setFont("bold", 7.6, C.ink);
  text("Условия", M, y + 3.5);
  setFont("normal", 7, C.muted);
  const terms = [
    "Цены действительны 14 дней с даты предложения и уточняются после бесплатного замера в СПб и ЛО.",
    "Окончательная смета фиксируется в договоре. Гарантия на работы — 2 года.",
    `Связь: ${CONFIG.phoneText} · info@gsetup.ru · t.me/gsetup · gsetup.ru`,
  ];
  let termY = y + 8;
  for (const term of terms) {
    const lines = doc.splitTextToSize(term, CONTENT_W - 2) as string[];
    doc.text(lines, M, termY, { lineHeightFactor: 1.3 });
    termY += lines.length * 3.2 + 1.2;
  }

  // ================= КОЛОНТИТУЛЫ =================
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page);
    doc.setDrawColor(C.line[0], C.line[1], C.line[2]);
    doc.setLineWidth(0.3);
    doc.line(M, 288.5, W - M, 288.5);
    doc.setFont("GSetup", "normal");
    doc.setFontSize(6.6);
    doc.setTextColor(C.muted[0], C.muted[1], C.muted[2]);
    doc.text("GSETUP — игровыми пространствами занимаемся целиком: проект · оборудование · монтаж · настройка", M, 292.5);
    doc.text(`стр. ${page} из ${pages}`, W - M, 292.5, { align: "right" });
  }

  return doc;
}

export async function downloadProposalPdf(estimate: EstimateSnapshot, meta: ProposalMeta) {
  const doc = await buildProposalPdf(estimate, meta);
  const now = new Date();
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  doc.save(`GSETUP-KP-${stamp}.pdf`);
}
