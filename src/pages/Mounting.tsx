import { useEffect, useState } from "react";
import {
  ArrowRight,
  Award,
  Check,
  Clock,
  Ruler,
  Search,
  ShieldCheck,
  Wrench,
  Zap,
} from "lucide-react";
import { Link } from "react-router-dom";
import SetupCalculator from "../components/SetupCalculator";
import { FULL_MOUNTING_PRICE_LIST, MOUNTING_CATEGORIES } from "../data/mountingCatalog";
import { CONFIG } from "../config";

const openRequest = () => window.dispatchEvent(new Event("gsetup:request"));

export default function Mounting() {
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  useEffect(() => {
    const prevTitle = document.title;
    document.title = "Монтаж оборудования и подсветки под ключ — GSETUP СПб";
    return () => {
      document.title = prevTitle;
    };
  }, []);

  const filteredServices = FULL_MOUNTING_PRICE_LIST.filter((item) => {
    if (activeCategory !== "all" && item.category !== activeCategory) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        item.name.toLowerCase().includes(q) ||
        item.targetEquipment.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  return (
    <main>
      {/* Hero Header */}
      <section className="border-b border-line bg-gradient-to-b from-[#101f16] via-[#0a0f13] to-[#0a0f13]">
        <div className="mx-auto max-w-[1280px] px-4 py-8 md:px-6 md:py-14">
          <nav className="text-xs text-zinc-500" aria-label="Навигационная цепочка">
            <Link to="/" className="hover:text-neon">
              Главная
            </Link>{" "}
            / <span className="text-zinc-300">Монтаж оборудования</span>
          </nav>

          <div className="mt-5 grid grid-cols-1 items-center gap-8 lg:grid-cols-[1.25fr_1fr]">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-neon/40 bg-neon/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-neon">
                <Wrench size={14} /> Сервисно-монтажная служба GSETUP
              </span>
              <h1 className="font-display mt-4 text-[26px] font-black uppercase leading-tight min-[420px]:text-3xl sm:text-4xl md:text-5xl">
                Профессиональный <span className="text-neon">монтаж оборудования</span>
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-300 md:text-base">
                Установка и калибровка подсветки, монтаж профилей, настенных панелей, подключение умного дома и
                аккуратный Clean Desk кабель-менеджмент в Санкт-Петербурге и ЛО.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <Link to="/mounting#calculator" className="btn-neon flex items-center gap-2 rounded-xl px-7 py-4 text-xs">
                  Онлайн-калькулятор сметы <ArrowRight size={16} />
                </Link>
                <button
                  onClick={openRequest}
                  className="btn-outline flex items-center gap-2 rounded-xl px-6 py-4 text-xs"
                >
                  Вызвать замерщика (бесплатно)
                </button>
              </div>

              {/* Trust Badges */}
              <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { icon: ShieldCheck, title: "Гарантия 2 года", sub: "по договору" },
                  { icon: Zap, title: "Без висящих проводов", sub: "скрытые трассы" },
                  { icon: Clock, title: "Монтаж 1–2 дня", sub: "в удобное время" },
                  { icon: Ruler, title: "Бесплатный замер", sub: "в черте СПб" },
                ].map((b, idx) => (
                  <div key={idx} className="rounded-xl border border-white/5 bg-black/40 p-3">
                    <b.icon size={18} className="text-neon" />
                    <div className="font-display mt-2 text-xs font-bold text-white">{b.title}</div>
                    <div className="text-[10px] text-zinc-400">{b.sub}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Visual preview card */}
            <div className="card relative overflow-hidden border-neon/30 p-6 shadow-[0_0_50px_rgba(145,239,77,0.1)]">
              <div className="flex items-center justify-between border-b border-line pb-4">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-neon">Стандарт качества GSETUP</span>
                  <div className="font-display text-lg font-extrabold uppercase">Никаких компромиссов</div>
                </div>
                <Award size={32} className="text-neon" />
              </div>

              <ul className="mt-5 space-y-3 text-xs leading-snug text-zinc-300">
                <li className="flex items-start gap-2.5">
                  <Check size={16} className="mt-0.5 shrink-0 text-neon" />
                  <span>
                    <b>Только пайка с термоусадкой</b> — никаких дешёвых пластиковых клипс, которые окисляются и искрят со временем.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check size={16} className="mt-0.5 shrink-0 text-neon" />
                  <span>
                    <b>Расчёт запаса блоков питания +30%</b> — оборудование не перегревается, не гудит и служит годами.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check size={16} className="mt-0.5 shrink-0 text-neon" />
                  <span>
                    <b>Идеальный запил углов под 45°</b> — торцовочной пилой по металлу, рассеиватели стыкуются без световых щелей.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check size={16} className="mt-0.5 shrink-0 text-neon" />
                  <span>
                    <b>Финальная пусконаладка</b> — не просто включаем свет, а программируем удобные сценарии для игр, работы и кино.
                  </span>
                </li>
              </ul>

              <div className="mt-6 rounded-xl border border-line bg-black/50 p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-400">Свяжитесь напрямую с мастером:</span>
                  <a href={CONFIG.phone} className="font-display font-extrabold text-neon hover:underline">
                    {CONFIG.phoneText}
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Estimator / Calculator */}
      <section className="mx-auto max-w-[1680px] px-3 py-10 sm:px-4 md:px-6 md:py-14">
        <SetupCalculator id="calculator" />
      </section>

      {/* Comprehensive Catalog Price List */}
      <section className="border-t border-line bg-[#060a0c]">
        <div className="mx-auto max-w-[1280px] px-4 py-12 md:px-6 md:py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-neon">
                Полный прайс-лист сервисной службы
              </span>
              <h2 className="font-display mt-2 text-2xl font-black uppercase md:text-4xl">
                Расценки на монтаж <span className="text-neon">всего оборудования</span>
              </h2>
              <p className="mt-2 max-w-2xl text-xs leading-relaxed text-zinc-400 md:text-sm">
                Предварительные расценки на установку световых лент, профилей, умных устройств Govee, Yeelight,
                Philips Hue, Яндекс и периферии из нашего каталога. Итоговая смета уточняется по условиям монтажа.
              </p>
            </div>
            <button
              onClick={openRequest}
              className="btn-outline flex items-center gap-2 rounded-xl px-5 py-3 text-xs"
            >
              Запросить подбор с монтажом
            </button>
          </div>

          {/* Filters & Search */}
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <div className="relative min-w-[240px] flex-1">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                className="input !pl-10 text-xs"
                placeholder="Поиск услуги или оборудования (например: Govee, профиль, кабель, ТВ)…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {/* Category Tabs */}
          <div className="scrollbar-thin mt-4 flex gap-2 overflow-x-auto pb-2">
            <button
              onClick={() => setActiveCategory("all")}
              className={`shrink-0 rounded-full border px-4 py-2 text-xs transition ${
                activeCategory === "all"
                  ? "border-neon bg-neon/15 font-bold text-neon"
                  : "border-white/10 text-zinc-300 hover:border-white/30"
              }`}
            >
              Все услуги ({FULL_MOUNTING_PRICE_LIST.length})
            </button>
            {MOUNTING_CATEGORIES.map((cat) => {
              const count = FULL_MOUNTING_PRICE_LIST.filter((item) => item.category === cat).length;
              return (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`shrink-0 rounded-full border px-4 py-2 text-xs transition ${
                    activeCategory === cat
                      ? "border-neon bg-neon/15 font-bold text-neon"
                      : "border-white/10 text-zinc-300 hover:border-white/30"
                  }`}
                >
                  {cat} ({count})
                </button>
              );
            })}
          </div>

          {/* Service Cards Grid */}
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredServices.map((service) => (
              <div
                key={service.id}
                className="card flex flex-col justify-between p-5 transition hover:border-neon/50 hover:shadow-[0_0_30px_rgba(145,239,77,0.1)]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-neon">
                      {service.category}
                    </span>
                    <span className="rounded-full bg-white/5 px-2 py-0.5 text-[9px] text-zinc-400">
                      2 года гарантии
                    </span>
                  </div>

                  <h3 className="font-display mt-2 text-base font-extrabold uppercase leading-snug text-white">
                    {service.name}
                  </h3>

                  <div className="mt-1 text-[11px] text-zinc-400">
                    Оборудование: <b className="text-zinc-200">{service.targetEquipment}</b>
                  </div>

                  <div className="mt-4 flex items-baseline gap-1.5 border-y border-line py-2.5">
                    <span className="font-display text-2xl font-black text-neon">{service.price}</span>
                    <span className="text-xs font-semibold text-zinc-400">{service.unit}</span>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-zinc-300">{service.description}</p>

                  <ul className="mt-4 space-y-1.5 text-[11px] text-zinc-400">
                    {service.details.map((d, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Check size={13} className="mt-0.5 shrink-0 text-neon" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-2">
                  <button
                    onClick={openRequest}
                    className="btn-outline w-full rounded-lg py-2.5 text-center text-[10px] font-bold uppercase transition"
                  >
                    Заказать монтаж
                  </button>
                </div>
              </div>
            ))}
          </div>

          {filteredServices.length === 0 && (
            <div className="card mt-8 p-12 text-center text-zinc-400">
              По вашему запросу услуг не найдено. Попробуйте изменить поиск или{" "}
              <button onClick={openRequest} className="text-neon underline">
                напишите нам для индивидуального расчёта
              </button>
              .
            </div>
          )}
        </div>
      </section>

      {/* How Installation Works */}
      <section className="mx-auto max-w-[1280px] px-4 py-12 md:px-6 md:py-16">
        <div className="text-center">
          <span className="text-[11px] font-bold uppercase tracking-wider text-neon">Простой и прозрачный процесс</span>
          <h2 className="font-display mt-2 text-2xl font-black uppercase md:text-3xl">
            Как мы выполняем монтаж
          </h2>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              num: "01",
              title: "Выезд и замер",
              desc: "Приезжаем на объект с лазерным инструментом, фиксируем размеры трасс, материал стен и точки питания.",
            },
            {
              num: "02",
              title: "Проект и смета",
              desc: "Считаем нагрузку на проводку, подбираем блоки питания с запасом и фиксируем итоговую стоимость до рубля.",
            },
            {
              num: "03",
              title: "Чистовой монтаж",
              desc: "Запил профилей, пайка, укладка лент и кабель-менеджмент с пылеудалением без мусора в квартире.",
            },
            {
              num: "04",
              title: "Пусконаладка",
              desc: "Калибруем камеры ТВ-подсветки, привязываем всё к Алисе и настраиваем световые сцены под ваш режим.",
            },
          ].map((step, idx) => (
            <div key={idx} className="card relative p-6">
              <span className="font-display text-3xl font-black text-neon/40">{step.num}</span>
              <h3 className="font-display mt-2 text-base font-extrabold uppercase">{step.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-zinc-400">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="border-t border-line bg-gradient-to-r from-[#0c1a10] via-[#0a0f13] to-[#0c1a10]">
        <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-6 px-4 py-10 md:px-6 lg:flex-row lg:items-center">
          <div>
            <h2 className="font-display text-2xl font-extrabold uppercase md:text-3xl">
              Нужен расчёт монтажа под вашу комнату?
            </h2>
            <p className="mt-2 max-w-xl text-sm text-zinc-400">
              Выезд специалиста на замер по Санкт-Петербургу бесплатный. Составим детальную смету без скрытых доплат.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button onClick={openRequest} className="btn-neon flex items-center gap-3 rounded-xl px-7 py-4 text-sm">
              Вызвать замерщика <ArrowRight size={17} />
            </button>
            <Link to="/catalog" className="btn-outline flex items-center gap-2 rounded-xl px-6 py-4 text-xs">
              Выбрать оборудование
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
