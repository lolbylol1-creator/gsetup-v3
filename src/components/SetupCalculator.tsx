import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Calculator, CheckCircle2, Download, Lightbulb, Minus, Plus, Ruler, Send, Trash2, Wrench } from "lucide-react";
import { actions, fmtPrice, useDB, useSelection, type Product } from "../store";
import { CONFIG } from "../config";
import { FULL_MOUNTING_PRICE_LIST } from "../data/mountingCatalog";
import {
  calculateEquipment,
  describeEstimate,
  formatMoney,
  formatQuantity,
  getDesignCost,
  getProductMounting,
  roundMoney,
  type EquipmentChoice,
  type EstimateSnapshot,
} from "../utils/estimate";
import CatalogEquipmentPicker from "./CatalogEquipmentPicker";
import { ProductImage } from "./ProductCard";
import LocationPicker from "./LocationPicker";
import { formatLocation, useSelectedLocation } from "../locationStore";
import { downloadProposalPdf } from "../utils/proposalPdf";

export interface CalculatorProps {
  id?: string;
  className?: string;
}

interface CalculatorDraft {
  area: string;
  tierId: string;
  equipment: EquipmentChoice[];
  extras: string[];
}

const DRAFT_KEY = "gsetup-catalog-estimate-v1";
const EXTRA_IDS = ["m-smart-scenes", "m-desk-cablemgmt"];
const moneyOrRequest = (value: number | null) => value === null ? "По запросу" : formatMoney(value);
const unitName = (unit: string) => unit.replace(/^₽\s*\/\s*/, "");
// Услуга без тарифа (undefined) не считается выбранной: сумма будет уточняться.
const newChoice = (product: Product): EquipmentChoice => ({
  productId: product.id,
  quantity: 1,
  install: getProductMounting(product) != null,
  metersPerUnit: null,
});

function readDraft(products: Product[], selection: string[], tierId: string): CalculatorDraft {
  const fallback: CalculatorDraft = {
    area: "18",
    tierId,
    equipment: products.filter((product) => selection.includes(product.id)).map(newChoice),
    extras: [],
  };
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return fallback;
    const saved = JSON.parse(raw) as Partial<CalculatorDraft>;
    const validIds = new Set(products.map((product) => product.id));
    const seen = new Set<string>();
    const equipment = Array.isArray(saved.equipment) ? saved.equipment.filter((item) => {
      if (!item || !validIds.has(item.productId) || seen.has(item.productId)) return false;
      seen.add(item.productId);
      return true;
    }).map((item) => ({
      productId: item.productId,
      quantity: Number.isFinite(item.quantity) ? Math.max(1, Math.min(100, Math.floor(item.quantity))) : 1,
      install: item.install !== false,
      metersPerUnit: typeof item.metersPerUnit === "number" && Number.isFinite(item.metersPerUnit) && item.metersPerUnit >= 0 && item.metersPerUnit <= 1000 ? item.metersPerUnit : null,
    })) : fallback.equipment;
    return {
      area: typeof saved.area === "string" ? saved.area : "18",
      tierId: typeof saved.tierId === "string" ? saved.tierId : tierId,
      equipment,
      extras: Array.isArray(saved.extras) ? [...new Set(saved.extras.filter((item) => EXTRA_IDS.includes(item)))] : [],
    };
  } catch {
    return fallback;
  }
}

export default function SetupCalculator({ id = "calculator", className = "" }: CalculatorProps) {
  const db = useDB();
  const selection = useSelection();
  const location = useSelectedLocation();
  const products = useMemo(() => db.products.filter((product) => !product.hidden), [db.products]);
  const productMap = useMemo(() => new Map(products.map((product) => [product.id, product])), [products]);
  const tiers = db.design.tiers;
  const [draft, setDraft] = useState<CalculatorDraft>(() => readDraft(products, selection, (tiers.find((tier) => tier.popular) || tiers[0])?.id || "none"));
  const [pickerOpen, setPickerOpen] = useState(false);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState<{ estimate: EstimateSnapshot; delivered: boolean; leadId: string } | null>(null);

  useEffect(() => {
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); } catch { /* The calculator still works without draft storage. */ }
  }, [draft]);

  useEffect(() => {
    setDraft((current) => {
      const equipment = current.equipment.filter((item) => productMap.has(item.productId));
      const tierId = current.tierId === "none" || tiers.some((tier) => tier.id === current.tierId) ? current.tierId : "none";
      return equipment.length === current.equipment.length && tierId === current.tierId ? current : { ...current, equipment, tierId };
    });
  }, [productMap, tiers]);

  const lines = useMemo(() => draft.equipment.flatMap((choice) => {
    const product = productMap.get(choice.productId);
    return product ? [calculateEquipment(choice, product)] : [];
  }), [draft.equipment, productMap]);
  const selectedIds = lines.map((line) => line.product.id);
  const selectedTier = tiers.find((tier) => tier.id === draft.tierId);
  const parsedArea = Number(draft.area.replace(",", "."));
  const validArea = Number.isFinite(parsedArea) && parsedArea >= 5 && parsedArea <= 150;
  const area = validArea ? parsedArea : 0;
  const designCost = selectedTier && !validArea ? null : getDesignCost(selectedTier, area);
  const extraServices = FULL_MOUNTING_PRICE_LIST.filter((service) => EXTRA_IDS.includes(service.id));
  const selectedExtras = extraServices.filter((service) => draft.extras.includes(service.id));
  const equipmentCost = roundMoney(lines.reduce((sum, line) => sum + (line.equipmentCost ?? 0), 0));
  const mountingCost = roundMoney(lines.reduce((sum, line) => sum + (line.mountingCost ?? 0), 0) + selectedExtras.reduce((sum, service) => sum + service.priceValue, 0));
  const equipmentOnRequest = lines.filter((line) => line.equipmentCost === null).length;
  const mountingOnRequest = lines.filter((line) => line.mountingCost === null).length;
  const requiresQuote = equipmentOnRequest > 0 || mountingOnRequest > 0 || designCost === null;
  const knownTotal = roundMoney((designCost ?? 0) + equipmentCost + mountingCost);
  const hasChoices = lines.length > 0 || !!selectedTier || selectedExtras.length > 0;
  const selectionToImport = selection.filter((productId) => productMap.has(productId) && !selectedIds.includes(productId));

  const updateChoice = (productId: string, patch: Partial<EquipmentChoice>) => {
    setDraft((current) => ({ ...current, equipment: current.equipment.map((choice) => choice.productId === productId ? { ...choice, ...patch } : choice) }));
  };
  const toggleProduct = (productId: string) => {
    const product = productMap.get(productId);
    if (!product) return;
    setDraft((current) => ({
      ...current,
      equipment: current.equipment.some((choice) => choice.productId === productId)
        ? current.equipment.filter((choice) => choice.productId !== productId)
        : [...current.equipment, newChoice(product)],
    }));
  };
  const importSelection = () => setDraft((current) => ({
    ...current,
    equipment: [...current.equipment, ...selection.filter((productId) => productMap.has(productId) && !current.equipment.some((choice) => choice.productId === productId)).map((productId) => newChoice(productMap.get(productId)!))],
  }));

  const snapshot = (): EstimateSnapshot => ({
    createdAt: new Date().toISOString(),
    location: { ...location },
    area,
    design: { id: selectedTier?.id || null, name: selectedTier?.name || "Без проекта", rate: selectedTier?.price || "", total: designCost },
    equipment: lines.map((line) => ({ productId: line.product.id, name: line.product.name, sku: line.product.sku, quantity: line.choice.quantity, unitPrice: line.product.price > 0 ? line.product.price : null, total: line.equipmentCost })),
    mounting: lines.map((line) => ({
      productId: line.product.id,
      productName: line.product.name,
      serviceId: line.service?.id || null,
      serviceName: line.service?.name || (line.service === null ? "Монтаж не требуется" : "Индивидуальная оценка монтажа"),
      quantity: line.measure,
      unit: line.service ? unitName(line.service.unit) : "ед.",
      rate: line.service?.priceValue ?? null,
      total: line.mountingCost,
      included: line.choice.install && !!line.service,
    })),
    extraServices: selectedExtras.map((service) => ({ id: service.id, name: service.name, total: service.priceValue })),
    totals: { equipment: equipmentCost, mounting: mountingCost, knownTotal, equipmentOnRequest, mountingOnRequest, requiresQuote },
  });

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (busy) return;
    if (!validArea) return setError("Укажите площадь от 5 до 150 м².");
    if (!hasChoices) return setError("Выберите оборудование, проектирование или дополнительные работы.");
    if (!name.trim() || contact.trim().length < 3) return setError("Укажите имя и контакт для связи.");
    const estimate = snapshot();
    setBusy(true);
    try {
      const result = await actions.addLead({ name: name.trim(), contact: contact.trim(), comment: describeEstimate(estimate, comment), ids: selectedIds, estimate, location: estimate.location, requestKind: "estimate" });
      setSubmitted({ estimate, delivered: result.delivered, leadId: result.lead.id });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось сохранить заявку. Попробуйте снова.");
    } finally {
      setBusy(false);
    }
  };

  const downloadEstimate = async () => {
    if (pdfBusy) return;
    const estimate = submitted?.estimate || snapshot();
    setPdfBusy(true);
    try {
      await downloadProposalPdf(estimate, {
        clientName: name.trim(),
        contact: contact.trim(),
        comment,
        designIncludes: selectedTier?.includes || [],
        designDuration: selectedTier?.duration || "",
        products: productMap,
      });
    } catch (err) {
      console.error("GSETUP KP PDF:", err);
      setError("Не удалось сформировать PDF. Попробуйте ещё раз.");
    } finally {
      setPdfBusy(false);
    }
  };

  return (
    <section id={id} className={`scroll-mt-24 ${className}`}>
      <div className="card overflow-hidden border-neon/40">
        <div className="flex flex-wrap items-start justify-between gap-5 border-b border-line bg-[#0b160e] p-6 md:p-10">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-neon"><Calculator size={15} /> Предварительная оценка</span>
            <h2 className="font-display mt-2 text-2xl font-black uppercase md:text-3xl">Стоимость вашего <span className="text-neon">сетапа</span></h2>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400">Выберите товары из каталога. Монтаж добавится автоматически по типу оборудования, количеству и метражу.</p>
          </div>
          <div className="text-left sm:text-right" aria-live="polite" aria-atomic="true">
            <p className="text-[10px] uppercase tracking-wider text-zinc-500">{requiresQuote ? "Рассчитанная часть" : "Предварительно от"}</p>
            <p className="font-display mt-1 text-3xl font-black text-neon">{knownTotal === 0 && requiresQuote ? "По запросу" : formatMoney(knownTotal)}</p>
            <p className="mt-1 text-[11px] text-zinc-500">Окончательная смета после уточнения условий</p>
          </div>
        </div>

        {submitted ? (
          <div className="p-8 text-center md:p-12">
            <CheckCircle2 size={50} className="mx-auto text-neon" />
            <h3 className="font-display mt-4 text-2xl font-extrabold">{submitted.delivered ? "Заявка отправлена" : "Оценка сохранена"}</h3>
            <p className="mt-3 text-sm text-zinc-300">В заявке сохранены товары, количество, метраж, монтажные работы и предварительный итог.</p>
            {submitted.estimate.location && <p className="mt-2 text-sm text-zinc-400">Город объекта: {formatLocation(submitted.estimate.location)}</p>}
            {!submitted.delivered && <p className="mx-auto mt-3 max-w-xl text-xs leading-relaxed text-zinc-500">{CONFIG.leadsEndpoint ? "Сервер не подтвердил доставку. Заявка сохранена в этом браузере; для передачи расчёта скачайте его и свяжитесь с нами." : "Сейчас сайт работает в локальном режиме: заявка доступна в админке этого браузера. Для передачи компании скачайте расчёт и отправьте его через контакты."}</p>}
            <p className="mt-2 text-[11px] text-zinc-500">Номер заявки: {submitted.leadId}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button type="button" onClick={() => setSubmitted(null)} className="btn-outline rounded-lg px-5 py-3 text-xs">Продолжить редактирование</button>
              <button type="button" onClick={downloadEstimate} className="btn-outline flex items-center gap-2 rounded-lg px-5 py-3 text-xs" disabled={pdfBusy}><Download size={15} /> {pdfBusy ? "Готовим PDF…" : "Скачать расчёт (PDF)"}</button>
              <a href={CONFIG.telegram} target="_blank" rel="noreferrer" className="btn-neon flex items-center gap-2 rounded-lg px-5 py-3 text-xs">Связаться <ArrowRight size={15} /></a>
            </div>
          </div>
        ) : (
          <form onSubmit={submit}>
            <fieldset disabled={busy} className="min-w-0 border-0 p-0 disabled:opacity-70">
              <div className="grid divide-y divide-line lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.35fr)_minmax(0,1.2fr)] lg:divide-x lg:divide-y-0">
                <div className="min-w-0 p-5 md:p-8">
                  <StepTitle number="01" icon={<Ruler size={18} />} title="Проектирование" />
                  <label className="mt-5 block text-xs text-zinc-400">Площадь помещения, м²
                    <input type="number" min="5" max="150" step="0.1" required value={draft.area} onChange={(event) => setDraft((current) => ({ ...current, area: event.target.value }))} className="input mt-2" />
                  </label>
                  <input type="range" min="5" max="150" step="1" value={validArea ? area : 18} onChange={(event) => setDraft((current) => ({ ...current, area: event.target.value }))} className="my-4 w-full accent-[#91EF4D]" aria-label="Площадь помещения" />
                  <div className="space-y-2">
                    {tiers.map((tier) => (
                      <label key={tier.id} className={`flex cursor-pointer gap-2.5 rounded-lg border p-3 ${draft.tierId === tier.id ? "border-neon/60 bg-neon/5" : "border-line"}`}>
                        <input type="radio" name={`${id}-design-tier`} checked={draft.tierId === tier.id} onChange={() => setDraft((current) => ({ ...current, tierId: tier.id }))} className="mt-1 h-4 w-4 shrink-0 accent-[#91EF4D]" />
                        <span className="min-w-0">
                          <span className="block text-sm font-bold">{tier.name}</span>
                          <span className="mt-1 block text-xs font-semibold text-neon">{tier.price}</span>
                          <span className="mt-2 block text-[11px] leading-relaxed text-zinc-500">{tier.includes.slice(0, 3).join(" / ")}</span>
                        </span>
                      </label>
                    ))}
                    <label className={`flex cursor-pointer items-center gap-2.5 rounded-lg border p-3 ${draft.tierId === "none" ? "border-neon/60 bg-neon/5" : "border-line"}`}>
                      <input type="radio" name={`${id}-design-tier`} checked={draft.tierId === "none"} onChange={() => setDraft((current) => ({ ...current, tierId: "none" }))} className="h-4 w-4 accent-[#91EF4D]" />
                      <span className="text-sm">Без проектирования</span>
                    </label>
                  </div>
                  <Subtotal label="Проектирование" value={moneyOrRequest(designCost)} />
                  <Link to="/design" className="mt-4 inline-block text-xs text-zinc-500 hover:text-neon">Подробнее о пакетах</Link>
                </div>

                <div className="min-w-0 p-5 md:p-8">
                  <StepTitle number="02" icon={<Lightbulb size={18} />} title="Оборудование" />
                  <p className="mt-3 text-[11px] leading-relaxed text-zinc-500">Товары и цены синхронизированы с каталогом. Цена применяется за товар или упаковку, а не за метр.</p>
                  <button type="button" onClick={() => setPickerOpen(true)} className="btn-neon mt-4 flex w-full items-center justify-center gap-2 rounded-lg px-3 py-3 text-[11px]"><Plus size={15} /> Выбрать из каталога</button>
                  {selectionToImport.length > 0 && <button type="button" onClick={importSelection} className="mt-3 w-full text-xs text-neon hover:underline">Добавить из моей подборки ({selectionToImport.length})</button>}
                  <div className="mt-5 divide-y divide-line">
                    {lines.map((line) => (
                      <div key={line.product.id} className="py-4 first:pt-0">
                        <div className="flex gap-3">
                          <div className="h-20 w-20 shrink-0 overflow-hidden rounded bg-white/5"><ProductImage p={line.product} className="h-full w-full" /></div>
                          <div className="min-w-0 flex-1">
                            <Link to={`/catalog/${line.product.id}`} target="_blank" rel="noreferrer" className="block text-sm font-semibold leading-snug hover:text-neon">{line.product.name}</Link>
                            {line.product.sku && <p className="mt-1 text-[10px] text-zinc-500">Арт. {line.product.sku}</p>}
                            <p className="mt-1 text-[11px] text-zinc-400">{fmtPrice(line.product.price)} / товар{line.product.length ? ` (${line.product.length})` : ""}</p>
                          </div>
                          <button type="button" onClick={() => toggleProduct(line.product.id)} className="self-start p-1 text-zinc-500 hover:text-red-400" aria-label={`Удалить из расчёта: ${line.product.name}`}><Trash2 size={15} /></button>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                          <QuantityControl value={line.choice.quantity} label={line.product.name} onChange={(quantity) => updateChoice(line.product.id, { quantity })} />
                          <span className={`text-xs font-bold ${line.equipmentCost === null ? "text-zinc-500" : "text-zinc-200"}`}>{moneyOrRequest(line.equipmentCost)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  {!lines.length && <p className="py-8 text-center text-xs leading-relaxed text-zinc-500">Пока ничего не выбрано. Откройте каталог и добавьте оборудование в оценку.</p>}
                  {lines.length > 0 && <button type="button" onClick={() => setDraft((current) => ({ ...current, equipment: [] }))} className="mt-2 text-[11px] text-zinc-500 hover:text-red-400">Очистить оборудование</button>}
                  <Subtotal label="Оборудование с ценой" value={formatMoney(equipmentCost)} />
                  {equipmentOnRequest > 0 && <p role="status" className="mt-2 text-[11px] leading-relaxed text-zinc-500">Ещё {equipmentOnRequest} поз. по запросу. Они входят в заявку, но не считаются бесплатными и не включены в сумму.</p>}
                </div>

                <div className="min-w-0 p-5 md:p-8">
                  <StepTitle number="03" icon={<Wrench size={18} />} title="Монтаж" />
                  <p className="mt-3 text-[11px] leading-relaxed text-zinc-500">Монтаж рассчитан по каждой модели. Ленты и профили оплачиваются по фактическому метражу, остальные работы по штукам или комплектам.</p>
                  <div className="mt-5 divide-y divide-line">
                    {lines.map((line) => (
                      <div key={line.product.id} className={`py-4 first:pt-0 ${!line.choice.install ? "opacity-60" : ""}`}>
                        <label className="flex cursor-pointer gap-2.5">
                          <input type="checkbox" checked={line.choice.install && line.service !== null} disabled={line.service === null} onChange={(event) => updateChoice(line.product.id, { install: event.target.checked })} className="mt-1 h-4 w-4 shrink-0 accent-[#91EF4D]" />
                          <span className="min-w-0"><span className="block text-xs font-bold leading-relaxed">{line.product.name}</span><span className="mt-1 block text-[11px] leading-relaxed text-zinc-500">{line.service?.name || (line.service === null ? "Монтаж не требуется" : "Работы уточняются индивидуально")}</span></span>
                        </label>
                        {line.metered && line.choice.install && <label className="ml-6 mt-3 block text-[11px] text-zinc-400">Метраж монтажа на 1 товар / упаковку, м
                          <input type="number" min="0.1" max="1000" step="0.1" value={line.metersPerUnit === 0 ? "" : line.metersPerUnit ?? ""} onChange={(event) => updateChoice(line.product.id, { metersPerUnit: event.target.value === "" ? 0 : Number(event.target.value) })} placeholder="Укажите метраж" className="input mt-1 !py-1.5" />
                          {line.measure !== null && <span className="mt-1 block text-zinc-500">Всего: {formatQuantity(line.measure)} м на {line.choice.quantity} ед.</span>}
                        </label>}
                        <div className="ml-6 mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="text-zinc-500">{line.service ? `${formatMoney(line.service.priceValue)} / ${unitName(line.service.unit)}` : line.service === null ? "Без монтажных работ" : "Тариф по запросу"}</span>
                          <span className="font-bold text-neon">{!line.choice.install || line.service === null ? "Не включено" : moneyOrRequest(line.mountingCost)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  {!lines.length && <p className="py-8 text-center text-xs text-zinc-500">Выберите оборудование, чтобы увидеть его монтаж.</p>}
                  <div className="mt-5 border-t border-line pt-4">
                    <p className="mb-3 text-[10px] font-bold uppercase tracking-wider text-zinc-500">Дополнительные работы, по желанию</p>
                    {extraServices.map((service) => <label key={service.id} className="mb-3 flex cursor-pointer gap-2 text-[11px] leading-relaxed text-zinc-400"><input type="checkbox" checked={draft.extras.includes(service.id)} onChange={(event) => setDraft((current) => ({ ...current, extras: event.target.checked ? [...current.extras, service.id] : current.extras.filter((value) => value !== service.id) }))} className="mt-0.5 h-4 w-4 shrink-0 accent-[#91EF4D]" /><span>{service.name}<span className="mt-1 block text-neon">{formatMoney(service.priceValue)} / {unitName(service.unit)}</span></span></label>)}
                  </div>
                  <Subtotal label="Рассчитанный монтаж" value={formatMoney(mountingCost)} />
                  {mountingOnRequest > 0 && <p role="status" className="mt-2 text-[11px] leading-relaxed text-zinc-500">У {mountingOnRequest} поз. не уточнены метраж или тариф. Эти работы указаны в заявке как «по запросу».</p>}
                </div>
              </div>

              <div className="grid gap-7 border-t border-line bg-[#07100a] p-5 md:p-7 lg:grid-cols-2">
                <div>
                  <h3 className="font-display text-base font-extrabold uppercase">Предварительная оценка</h3>
                  <dl className="mt-4 space-y-2 text-xs text-zinc-400">
                    <div className="flex justify-between gap-3"><dt>Проектирование</dt><dd>{moneyOrRequest(designCost)}</dd></div>
                    <div className="flex justify-between gap-3"><dt>Оборудование с указанной ценой</dt><dd>{formatMoney(equipmentCost)}</dd></div>
                    <div className="flex justify-between gap-3"><dt>Монтаж и выбранные дополнительные работы</dt><dd>{formatMoney(mountingCost)}</dd></div>
                  </dl>
                  <p className="mt-4 text-[11px] text-zinc-500">{requiresQuote ? "Рассчитанная часть, без позиций по запросу" : "Предварительно от"}</p>
                  <p className="font-display mt-1 text-3xl font-black text-neon" aria-live="polite">{knownTotal === 0 && requiresQuote ? "По запросу" : formatMoney(knownTotal)}</p>
                  <p className="mt-3 text-[11px] leading-relaxed text-zinc-500">Метраж можно уменьшить до фактически устанавливаемой длины. Покупка профилей, блоков питания и хабов не добавляется автоматически: выбирайте их отдельно в каталоге. Итоговые цены и условия монтажа согласуются после замера.</p>
                </div>
                <div className="space-y-3">
                  <h3 className="font-display text-base font-extrabold uppercase">Сохранить оценку как заявку</h3>
                  <LocationPicker disabled={busy} />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input required maxLength={100} autoComplete="name" className="input" placeholder="Ваше имя" aria-label="Ваше имя" value={name} onChange={(event) => setName(event.target.value)} />
                    <input required minLength={3} maxLength={200} autoComplete="tel" className="input" placeholder="Телефон или мессенджер" aria-label="Контакт для связи" value={contact} onChange={(event) => setContact(event.target.value)} />
                  </div>
                  <textarea maxLength={3000} className="input min-h-20" placeholder="Район, адрес объекта, пожелания к монтажу" aria-label="Комментарий к заявке" value={comment} onChange={(event) => setComment(event.target.value)} />
                  {error && <p role="alert" className="text-xs text-red-400">{error}</p>}
                  <button type="submit" disabled={!hasChoices || busy} className="btn-neon flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3.5 text-xs disabled:opacity-50"><Send size={15} />{busy ? "Сохранение заявки..." : "Отправить оценку как заявку"}</button>
                  <button type="button" onClick={downloadEstimate} disabled={!hasChoices || !validArea || pdfBusy} className="btn-outline flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 text-xs disabled:opacity-40"><Download size={15} /> {pdfBusy ? "Готовим PDF…" : "Скачать предварительный расчёт (PDF)"}</button>
                  <p className="text-[10px] leading-relaxed text-zinc-500">Нажимая кнопку, вы соглашаетесь на обработку персональных данных.{!CONFIG.leadsEndpoint && " Демо-режим: заявки сохраняются в админке текущего браузера."}</p>
                </div>
              </div>
            </fieldset>
          </form>
        )}
      </div>
      {pickerOpen && <CatalogEquipmentPicker selectedIds={selectedIds} onToggle={toggleProduct} onClose={() => setPickerOpen(false)} />}
    </section>
  );
}

function StepTitle({ number, title, icon }: { number: string; title: string; icon: ReactNode }) {
  return <div className="flex items-center gap-3 text-neon">{icon}<div><p className="text-[10px] font-semibold tracking-widest text-zinc-500">{number}</p><h3 className="font-display text-sm font-extrabold uppercase text-white">{title}</h3></div></div>;
}

function Subtotal({ label, value }: { label: string; value: string }) {
  return <div className="mt-5 flex items-start justify-between gap-3 border-t border-line pt-3 text-xs"><span className="text-zinc-500">{label}</span><span className="shrink-0 font-bold text-neon">{value}</span></div>;
}

function QuantityControl({ value, label, onChange }: { value: number; label: string; onChange: (value: number) => void }) {
  return (
    <div className="flex items-center gap-1.5">
      <button type="button" disabled={value <= 1} onClick={() => onChange(value - 1)} aria-label={`Уменьшить количество: ${label}`} className="rounded border border-line p-1.5 text-zinc-400 hover:text-neon disabled:opacity-30"><Minus size={12} /></button>
      <input type="number" min="1" max="100" step="1" value={value} onChange={(event) => { const quantity = Number(event.target.value); if (Number.isFinite(quantity)) onChange(Math.max(1, Math.min(100, Math.floor(quantity)))); }} aria-label={`Количество: ${label}`} className="input !w-14 !px-1 !py-1 text-center text-xs" />
      <button type="button" disabled={value >= 100} onClick={() => onChange(value + 1)} aria-label={`Увеличить количество: ${label}`} className="rounded border border-line p-1.5 text-zinc-400 hover:text-neon disabled:opacity-30"><Plus size={12} /></button>
      <span className="ml-1 text-[10px] text-zinc-500">ед.</span>
    </div>
  );
}