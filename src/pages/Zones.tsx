import { assetUrl } from "../utils/assets";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Eye, Lightbulb, Sparkles, X, Zap } from "lucide-react";

const openRequest = (comment: string) =>
  window.dispatchEvent(new CustomEvent("gsetup:request", { detail: { comment } }));

export interface LightZone {
  id: string;
  name: string;
  hint: string;
  price: string;
  color: string;
  points: string;
  labelAt: { x: number; y: number };
}

// Полигоны заданы в процентах холста (viewBox 0 0 100 66) и повторяют
// композицию изображения sol-gaming-room.jpg (пропорция 3:2).
export const LIGHT_ZONES: LightZone[] = [
  {
    id: "desk",
    name: "Рабочая зона",
    hint: "Подсветка столешницы и кромки стола",
    price: "от 2 900 ₽",
    color: "#91EF4D",
    points: "22,44 52,44 52,63 22,63",
    labelAt: { x: 37, y: 54 },
  },
  {
    id: "monitors",
    name: "Подсветка мониторов",
    hint: "Акцент за экранами, снижает усталость глаз",
    price: "от 3 400 ₽",
    color: "#7FD7FF",
    points: "26,22 50,22 50,42 26,42",
    labelAt: { x: 38, y: 33 },
  },
  {
    id: "wall",
    name: "Акцентная стена",
    hint: "Неоновый контур и графика на стене за сетапом",
    price: "от 5 200 ₽",
    color: "#C08CFF",
    points: "12,10 62,10 62,44 12,44",
    labelAt: { x: 20, y: 18 },
  },
  {
    id: "shelves",
    name: "Полки и ниши",
    hint: "Витринный свет коллекции и декора",
    price: "от 3 800 ₽",
    color: "#FFB86B",
    points: "56,12 88,12 88,52 56,52",
    labelAt: { x: 72, y: 32 },
  },
  {
    id: "ceiling",
    name: "Контур потолка",
    hint: "Равномерная заливка комнаты фоновым светом",
    price: "от 6 500 ₽",
    color: "#FFD86B",
    points: "6,2 94,2 94,10 6,10",
    labelAt: { x: 50, y: 6 },
  },
  {
    id: "floor",
    name: "Пол и цоколь",
    hint: "Мягкое свечение под мебелью",
    price: "от 3 200 ₽",
    color: "#FF8FB1",
    points: "8,63 92,63 92,66 8,66",
    labelAt: { x: 50, y: 64 },
  },
];

export default function Zones() {
  const [selected, setSelected] = useState<string[]>(["monitors", "wall", "ceiling"]);
  const [after, setAfter] = useState(true);
  const [hovered, setHovered] = useState<string | null>(null);

  useEffect(() => {
    const previous = document.title;
    document.title = "Интерактивные зоны подсветки игровой комнаты - GSETUP";
    return () => {
      document.title = previous;
    };
  }, []);

  const chosen = useMemo(() => LIGHT_ZONES.filter((z) => selected.includes(z.id)), [selected]);
  const total = chosen.length;

  const toggle = (id: string) =>
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));

  const requestText =
    "Расчёт подсветки по выбранным зонам:\n" +
    (chosen.length ? chosen.map((z) => `- ${z.name} (${z.price})`).join("\n") : "- зоны не выбраны");

  return (
    <main className="mx-auto max-w-[1400px] px-4 py-8 md:px-6 md:py-12">
      <nav className="text-xs text-zinc-500" aria-label="Навигационная цепочка">
        <Link to="/" className="hover:text-neon">
          Главная
        </Link>{" "}
        / <span className="text-zinc-300">Зоны подсветки</span>
      </nav>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-black uppercase leading-tight md:text-5xl">
            Зоны подсветки <span className="text-neon">игровой комнаты</span>
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-zinc-300">
            Нажмите на зону на схеме или выберите её в списке — она загорится на изображении. Переключатель
            <b className="text-neon"> «до монтажа» / «после монтажа»</b> показывает, как свет меняет атмосферу.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-full border border-line bg-black/40 p-1">
          <button
            type="button"
            onClick={() => setAfter(false)}
            className={`flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold transition ${!after ? "bg-white/10 text-white" : "text-zinc-500"}`}
            aria-pressed={!after}
          >
            <Eye size={15} /> До монтажа
          </button>
          <button
            type="button"
            onClick={() => setAfter(true)}
            className={`flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold transition ${after ? "bg-neon text-black" : "text-zinc-500"}`}
            aria-pressed={after}
          >
            <Sparkles size={15} /> После монтажа
          </button>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        {/* Interactive image */}
        <div className="card overflow-hidden p-0">
          <div className="relative aspect-[3/2] w-full overflow-hidden">
            <img
              src={assetUrl("/images/sol-gaming-room.jpg")}
              alt="Игровая комната: зоны подсветки"
              className={`h-full w-full object-cover transition-all duration-700 ${after ? "" : "brightness-[0.55] saturate-[0.45]"}`}
            />

            {/* Затемнение "до монтажа" */}
            {!after && (
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-black/50">
                <div className="absolute left-4 top-4 rounded-full bg-black/70 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-300">
                  Без подсветки
                </div>
              </div>
            )}

            {/* SVG с кликабельными зонами */}
            <svg
              viewBox="0 0 100 66"
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full"
              aria-label="Схема зон подсветки"
            >
              <defs>
                <filter id="zoneGlow" x="-40%" y="-40%" width="180%" height="180%">
                  <feGaussianBlur stdDeviation="1.6" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {LIGHT_ZONES.map((zone) => {
                const active = selected.includes(zone.id);
                const isHot = hovered === zone.id;
                const style: CSSProperties = { cursor: "pointer" };
                return (
                  <g key={zone.id} style={style}>
                    <polygon
                      points={zone.points}
                      fill={after && active ? zone.color : "transparent"}
                      fillOpacity={after && active ? 0.22 : 0}
                      stroke={active ? zone.color : "#ffffff"}
                      strokeOpacity={active ? 1 : isHot ? 0.8 : 0.32}
                      strokeWidth={isHot ? 0.9 : active ? 0.6 : 0.35}
                      strokeDasharray={active ? undefined : "1.4 1.4"}
                      filter={after && active ? "url(#zoneGlow)" : undefined}
                      className="transition-all duration-300"
                      onClick={() => toggle(zone.id)}
                      onMouseEnter={() => setHovered(zone.id)}
                      onMouseLeave={() => setHovered(null)}
                      role="button"
                      aria-pressed={active}
                      aria-label={`Зона: ${zone.name}`}
                    />
                    {after && active && (
                      <circle cx={zone.labelAt.x} cy={zone.labelAt.y} r="0.9" fill={zone.color} filter="url(#zoneGlow)" />
                    )}
                  </g>
                );
              })}
            </svg>

            {/* Подсказка */}
            {after && total > 0 && (
              <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-black/75 px-4 py-2 text-[11px] text-zinc-200 backdrop-blur">
                <Lightbulb size={14} className="text-neon" /> Активных зон: <b className="text-neon">{total}</b>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 p-4">
            <p className="text-[11px] text-zinc-500">
              Схема иллюстративная. Точное расположение зон определяется после замера помещения.
            </p>
            <button
              type="button"
              onClick={() => setSelected([])}
              className="text-[11px] text-zinc-500 hover:text-neon"
            >
              Сбросить выбор
            </button>
          </div>
        </div>

        {/* Zone list */}
        <aside className="card p-5">
          <h2 className="font-display text-lg font-extrabold uppercase">Выберите зоны</h2>
          <p className="mt-2 text-[11px] text-zinc-500">Цены указаны за монтаж с учётом материалов.</p>

          <ul className="mt-4 space-y-2">
            {LIGHT_ZONES.map((zone) => {
              const active = selected.includes(zone.id);
              return (
                <li key={zone.id}>
                  <button
                    type="button"
                    onClick={() => toggle(zone.id)}
                    onMouseEnter={() => setHovered(zone.id)}
                    onMouseLeave={() => setHovered(null)}
                    aria-pressed={active}
                    className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${
                      active ? "border-neon/60 bg-neon/5" : "border-line hover:border-white/25"
                    }`}
                  >
                    <span
                      className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border"
                      style={{ borderColor: zone.color, background: active ? zone.color : "transparent" }}
                    >
                      {active && <Check size={13} className="text-black" strokeWidth={3} />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: zone.color }} />
                        <span className="text-sm font-semibold text-white">{zone.name}</span>
                      </span>
                      <span className="mt-1 block text-[11px] leading-relaxed text-zinc-500">{zone.hint}</span>
                    </span>
                    <span className="shrink-0 text-[11px] font-bold text-neon">{zone.price}</span>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="mt-5 rounded-xl border border-line bg-black/40 p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-400">Выбрано зон</span>
              <b className="font-display text-lg text-neon">{total}</b>
            </div>
            <button
              type="button"
              onClick={() => openRequest(requestText)}
              disabled={!total}
              className="btn-neon mt-3 flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 text-xs disabled:opacity-50"
            >
              Рассчитать выбранные зоны <ArrowRight size={15} />
            </button>
            <Link
              to="/mounting#calculator"
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 px-4 py-2.5 text-[11px] text-zinc-300 hover:border-neon hover:text-neon"
            >
              <Zap size={14} /> Подобрать оборудование
            </Link>
          </div>
        </aside>
      </div>

      {/* Что даёт каждая зона */}
      <section className="mt-12">
        <h2 className="font-display text-2xl font-extrabold uppercase">Почему зоны важны</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              title: "Меньше нагрузки на глаза",
              text: "Фоновая подсветка за монитором выравнивает контраст между экраном и стеной, поэтому глаза устают медленнее.",
            },
            {
              title: "Сценарии под настроение",
              text: "Одна комната может быть рабочей днём, игровой вечером и кинозалом ночью — свет меняется одной командой.",
            },
            {
              title: "Чистый интерьер",
              text: "Провода прячутся в профили и кабель-каналы, светильники встраиваются в мебель, в комнате нет лишних деталей.",
            },
          ].map((item) => (
            <div key={item.title} className="card p-5">
              <div className="flex items-center gap-2">
                <Check size={17} className="text-neon" />
                <h3 className="font-display text-sm font-extrabold uppercase">{item.title}</h3>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-zinc-400">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-8">
        <div>
          <h2 className="font-display text-2xl font-extrabold uppercase">Соберите свой световой сценарий</h2>
          <p className="mt-2 text-sm text-zinc-400">Специалист приедет на бесплатный замер и покажет, как зоны лягут на вашу комнату.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => openRequest(requestText)}
            className="btn-neon flex items-center gap-3 rounded-xl px-7 py-4 text-xs"
          >
            Оставить заявку <ArrowRight size={16} />
          </button>
          <Link to="/mounting" className="btn-outline flex items-center gap-2 rounded-xl px-6 py-4 text-xs">
            Расценки на монтаж
          </Link>
        </div>
      </section>

      {selected.length > 0 && (
        <div className="fixed inset-x-0 bottom-4 z-30 flex justify-center px-4 lg:hidden">
          <div className="flex items-center gap-3 rounded-2xl border border-neon/40 bg-[#070c0e]/95 px-5 py-3 shadow-[0_0_40px_rgba(145,239,77,0.2)]">
            <span className="text-sm">
              Зон: <b className="text-neon">{total}</b>
            </span>
            <button
              type="button"
              onClick={() => openRequest(requestText)}
              className="btn-neon rounded-lg px-4 py-2 text-[11px]"
            >
              Рассчитать
            </button>
            <button type="button" onClick={() => setSelected([])} aria-label="Сбросить выбор зон">
              <X size={17} className="text-zinc-400" />
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
