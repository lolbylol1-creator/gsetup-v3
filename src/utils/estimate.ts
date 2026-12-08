import type { Product } from "../store";
import type { DesignTier } from "../data/siteContent";
import { FULL_MOUNTING_PRICE_LIST, type MountingService } from "../data/mountingCatalog";
import type { Location } from "../data/locations";
import { formatLocation } from "../locationStore";

export interface EquipmentChoice {
  productId: string;
  quantity: number;
  install: boolean;
  metersPerUnit: number | null;
}

export interface EquipmentEstimate {
  choice: EquipmentChoice;
  product: Product;
  equipmentCost: number | null;
  service: MountingService | null | undefined;
  metered: boolean;
  metersPerUnit: number | null;
  measure: number | null;
  mountingCost: number | null;
}

export interface EstimateSnapshot {
  createdAt: string;
  area: number;
  location?: Location;
  design: { id: string | null; name: string; rate: string; total: number | null };
  equipment: { productId: string; name: string; sku: string; quantity: number; unitPrice: number | null; total: number | null }[];
  mounting: { productId: string; productName: string; serviceId: string | null; serviceName: string; quantity: number | null; unit: string; rate: number | null; total: number | null; included: boolean }[];
  extraServices: { id: string; name: string; total: number }[];
  totals: { equipment: number; mounting: number; knownTotal: number; equipmentOnRequest: number; mountingOnRequest: number; requiresQuote: boolean };
}

export const formatMoney = (value: number) => `${value.toLocaleString("ru-RU", { maximumFractionDigits: 2 })} ₽`;
export const formatQuantity = (value: number) => value.toLocaleString("ru-RU", { maximumFractionDigits: 2 });
export const roundMoney = (value: number) => Math.round(value * 100) / 100;

export function parseRate(text: string): number | null {
  if (/бесплатно/i.test(text)) return 0;
  const normalized = text.replace(/[\u00a0\u202f]/g, " ");
  const match = normalized.match(/\d[\d ]*(?:[.,]\d+)?/);
  if (!match) return null;
  const value = Number(match[0].replace(/ /g, "").replace(",", "."));
  return Number.isFinite(value) && value >= 0 ? value : null;
}

export function getDesignCost(tier: DesignTier | undefined, area: number): number | null {
  if (!tier) return 0;
  const rate = parseRate(tier.price);
  if (rate === null) return null;
  const perSquareMeter = /(?:м|m)\s*(?:²|2)|кв\.?\s*м/i.test(tier.price);
  return roundMoney(rate * (perSquareMeter ? area : 1));
}

export function getProductLength(product: Product): number | null {
  const source = product.length || product.specs.find((spec) => /^длина$/i.test(spec.k))?.v || "";
  const normalized = source.trim().toLowerCase().replace(/,/g, ".");
  // Размер вида "1.5×2 м" (штора) означает общую длину двух сторон, а не один метр.
  const bundle = normalized.match(/^(\d+(?:\.\d+)?)\s*[xх×*]\s*(\d+(?:\.\d+)?)\s*(?:м|m)(?![а-яa-z])/);
  if (bundle) return roundMoney(Number(bundle[1]) * Number(bundle[2]));
  const single = normalized.match(/^(\d+(?:\.\d+)?)\s*(?:метр(?:а|ов)?|м|m)(?![а-яa-z])/);
  const length = single ? Number(single[1]) : null;
  return length !== null && length > 0 ? length : null;
}

export const isMeteredService = (service: MountingService | null | undefined) => !!service && /\/\s*м(?:\s|\.|$)/i.test(service.unit);

export function getProductMounting(product: Product): MountingService | null | undefined {
  if (product.mountingServiceId === "none") return null;
  if (product.mountingServiceId) return FULL_MOUNTING_PRICE_LIST.find((service) => service.id === product.mountingServiceId);

  const type = product.type.toLowerCase();
  const description = `${product.name} ${product.type} ${product.short} ${product.tags.join(" ")}`.toLowerCase();
  let serviceId: string | undefined;

  // Screen kits are charged per kit, never as ordinary strips by the meter.
  if (/hdmi|sync box/i.test(type) || /sync box/i.test(product.name)) serviceId = "m-tv-syncbox";
  else if (/tv backlight/.test(type)) serviceId = /philips|gradient/.test(description) ? "m-tv-gradient" : "m-tv-backlight";
  else if (/подсветка монитора|лампа для монитора/.test(type)) serviceId = "m-mon-lightbar";
  else if (/профиль/.test(type) || product.categoryId === "led-profiles") serviceId = /mic-fs|врезн|встраива/.test(description) ? "m-prof-recessed" : /corner|углов/.test(description) ? "m-prof-corner" : "m-prof-surface";
  else if (/cob/.test(type) || product.categoryId === "cob-strips") serviceId = "m-strip-cob";
  else if (/neon|неон/.test(type)) serviceId = "m-strip-neon";
  else if (/led strip|лента|удлинитель ленты/.test(type) || product.categoryId === "led-strips") serviceId = /rgbic|адресн|gradient/.test(description) ? "m-strip-rgbic" : "m-strip-smd";
  else if (/штора|curtain/.test(type)) serviceId = "m-curtain-lights";
  else if (/panels|панел|настенный светильник/.test(type)) serviceId = "m-panels-wall";
  else if (/световые колонки/.test(type)) serviceId = "m-light-bars";
  else if (/торшер|настольная лампа|световой модуль|^lamp$/.test(type)) serviceId = "m-floor-lamp";
  else if (/лампочка|bulb/.test(type)) serviceId = "m-smart-bulb";
  else if (/хаб|мост|hub|bridge/.test(type)) serviceId = "m-smart-hub";
  else if (/колонка/.test(type)) serviceId = "m-smart-station";
  else if (/выключатель/.test(type)) serviceId = /беспровод/.test(description) ? "m-smart-wireless-switch" : "m-smart-switches";
  else if (/розетка/.test(type)) serviceId = "m-smart-socket";
  else if (/блок питания/.test(type)) serviceId = "m-elec-powersupply";
  else if (/кронштейн/.test(type)) serviceId = "m-desk-monitorarm";
  else if (/монитор/.test(type) || product.categoryId === "monitors") serviceId = "m-monitor-install";
  else if (/gaming pc|компьютер/.test(type) || product.categoryId === "pc") serviceId = "m-desk-pcsetup";
  else if (/клавиатура|мышь|гарнитура/.test(type) || ["keyboards", "mice", "headsets"].includes(product.categoryId)) serviceId = "m-peripheral-config";
  else if (/кресло/.test(type) || product.categoryId === "chairs") serviceId = "m-chair-assembly";
  else if (/стол/.test(type) || product.categoryId === "desks") serviceId = "m-desk-assembly";
  else if (/кабель|провод/.test(type)) serviceId = "m-elec-cabling";

  return FULL_MOUNTING_PRICE_LIST.find((service) => service.id === serviceId);
}

export function calculateEquipment(choice: EquipmentChoice, product: Product): EquipmentEstimate {
  const service = getProductMounting(product);
  const metered = isMeteredService(service);
  const metersPerUnit = choice.metersPerUnit ?? getProductLength(product);
  const measure = metered ? (metersPerUnit !== null && metersPerUnit > 0 ? roundMoney(metersPerUnit * choice.quantity) : null) : choice.quantity;
  const equipmentCost = Number.isFinite(product.price) && product.price > 0 ? roundMoney(product.price * choice.quantity) : null;
  // service === null -> монтаж не требуется; service === undefined -> тариф не найден, сумма уточняется.
  const mountingCost =
    !choice.install || service === null ? 0 : service && measure !== null ? roundMoney(service.priceValue * measure) : null;
  return { choice, product, equipmentCost, service, metered, metersPerUnit, measure, mountingCost };
}

export function describeEstimate(estimate: EstimateSnapshot, comment: string): string {
  const cost = (value: number | null) => value === null ? "по запросу" : formatMoney(value);
  return [
    "ПРЕДВАРИТЕЛЬНАЯ ОЦЕНКА СЕТАПА",
    ...(estimate.location ? [`Город объекта: ${formatLocation(estimate.location)}`] : []),
    `Площадь: ${formatQuantity(estimate.area)} м²`,
    `Проектирование: ${estimate.design.name}${estimate.design.rate ? ` (${estimate.design.rate})` : ""}: ${cost(estimate.design.total)}`,
    "",
    "ОБОРУДОВАНИЕ ИЗ КАТАЛОГА",
    ...estimate.equipment.map((item) => `- ${item.name}${item.sku ? ` [${item.sku}]` : ""}: ${item.quantity} ед. × ${cost(item.unitPrice)} = ${cost(item.total)}`),
    `Рассчитанное оборудование: ${formatMoney(estimate.totals.equipment)}`,
    ...(estimate.totals.equipmentOnRequest ? [`Без цены: ${estimate.totals.equipmentOnRequest} поз. (не включены в итог)`] : []),
    "",
    "МОНТАЖ ПО КАЖДОМУ ТОВАРУ",
    ...estimate.mounting.map((item) => `- ${item.productName}: ${item.serviceName}${!item.included ? " / исключено из расчёта" : ` / ${item.quantity === null ? "метраж уточняется" : formatQuantity(item.quantity)} ${item.unit}, ставка ${cost(item.rate)}, сумма ${cost(item.total)}`}`),
    ...estimate.extraServices.map((item) => `- ${item.name}: ${formatMoney(item.total)}`),
    `Рассчитанный монтаж: ${formatMoney(estimate.totals.mounting)}`,
    "",
    `${estimate.totals.requiresQuote ? "РАССЧИТАННАЯ ЧАСТЬ" : "ПРЕДВАРИТЕЛЬНО ОТ"}: ${formatMoney(estimate.totals.knownTotal)}`,
    ...(estimate.totals.requiresQuote ? ["В итог не входят позиции с ценой по запросу и работы с неуточнённым метражом или тарифом."] : []),
    "Цены монтажа предварительные. Окончательная смета согласуется после уточнения условий установки.",
    ...(comment.trim() ? ["", `Комментарий: ${comment.trim()}`] : []),
  ].join("\n");
}