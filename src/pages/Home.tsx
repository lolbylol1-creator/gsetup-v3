import { assetUrl } from "../utils/assets";
import { Fragment, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Clapperboard,
  Gamepad2,
  Hammer,
  House,
  Inbox,
  Lightbulb,
  LifeBuoy,
  MessageCircle,
  MessagesSquare,
  Monitor,
  PartyPopper,
  PencilRuler,
  Phone,
  Puzzle,
  Ruler,
  Send,
  Settings,
  ShoppingCart,
  SlidersHorizontal,
  Wrench,
  Zap,
} from "lucide-react";
import { CONFIG } from "../config";
import { ZoomableImage } from "../components/ImageViewer";
import { useDB } from "../store";
import BrandCarousel from "../components/BrandCarousel";
import HomeCatalog from "../components/HomeCatalog";
import SystemExperience from "../components/SystemExperience";
import { normalizeHomeBlocks, type HomeBlockId } from "../data/homeBlocks";

const openRequest = () => window.dispatchEvent(new Event("gsetup:request"));

const QUICK = [
  { icon: PencilRuler, label: "Проектирование" },
  { icon: Hammer, label: "Ремонт" },
  { icon: Zap, label: "Электрика" },
  { icon: Gamepad2, label: "Gaming PC" },
  { icon: Lightbulb, label: "RGB / Govee" },
  { icon: House, label: "Умный дом" },
  { icon: Settings, label: "Настройка" },
  { icon: LifeBuoy, label: "Сервис и поддержка" },
];

// Сцены света: переключают подсветку первого экрана и акценты всей главной.
const SCENES = [
  { id: "games", label: "Игры", icon: Gamepad2, color: "#91ef4d" },
  { id: "cinema", label: "Кино", icon: Clapperboard, color: "#5b9dff" },
  { id: "work", label: "Работа", icon: Monitor, color: "#3de0f5" },
  { id: "party", label: "Вечеринка", icon: PartyPopper, color: "#ff4fd8" },
] as const;
type SceneId = (typeof SCENES)[number]["id"];

const DESIGN_GALLERY = [
  { src: assetUrl("/images/viz-3d.jpg"), alt: "3D-визуализация" },
  { src: assetUrl("/images/design-plan.svg"), alt: "План размещения: схематичный пример" },
  { src: assetUrl("/images/design-elevations.svg"), alt: "Развёртка стены: схематичный пример" },
  { src: assetUrl("/images/design-lighting.svg"), alt: "Электрика и свет: схематичный пример" },
  { src: assetUrl("/images/design-specification.svg"), alt: "Спецификация: схематичный пример" },
];

const STEPS = [
  { icon: Inbox, label: "Заявка" },
  { icon: MessagesSquare, label: "Консультация" },
  { icon: Ruler, label: "Проектирование" },
  { icon: Puzzle, label: "Подбор оборудования" },
  { icon: ShoppingCart, label: "Закупка" },
  { icon: Wrench, label: "Монтаж" },
  { icon: SlidersHorizontal, label: "Настройка" },
  { icon: CheckCircle2, label: "Готовый Setup" },
];

function SectionTitle({ title, sub, link, to, anchor }: { title: string; sub?: string; link?: string; to?: string; anchor?: string }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
      <h2 className="font-game text-xl font-bold tracking-tight md:text-2xl">
        {title} {sub && <span className="font-sans ml-2 align-middle text-[11px] font-medium tracking-wide text-zinc-400">/ {sub}</span>}
      </h2>
      {link && to && (
        <Link to={to} className="flex items-center gap-2 text-[11px] font-bold uppercase scene-link hover:underline">
          {link} <ArrowRight size={16} />
        </Link>
      )}
      {link && anchor && (
        <a href={anchor} className="flex items-center gap-2 text-[11px] font-bold uppercase scene-link hover:underline">
          {link} <ArrowRight size={16} />
        </a>
      )}
    </div>
  );
}

export default function Home() {
  const db = useDB();
  const [scene, setScene] = useState<SceneId>("games");
  const solutions = [...(db.solutions ?? [])]
    .filter((s) => !s.hidden)
    .sort((a, b) => a.order - b.order);
  const solutionGallery = solutions.map((s) => ({ src: s.image, alt: s.title }));
  const stats = [...(db.stats ?? [])].sort((a, b) => a.order - b.order);
  const mount = [...(db.mount ?? [])].filter((m) => !m.hidden).sort((a, b) => a.order - b.order);
  const heroImage = db.homeVisuals?.heroImage || assetUrl("/images/hero.jpg");
  const heroAlt = db.homeVisuals?.heroAlt || "Игровая комната GSETUP";
  const heroPosition = db.homeVisuals?.heroPosition || "65% center";
  const projects = [...(db.projects ?? [])]
    .filter((p) => !p.hidden)
    .sort((a, b) => a.order - b.order)
    .slice(0, 5);
  const projectGallery = projects
    .map((p) => p.gallery[0])
    .filter((image): image is { src: string; alt: string } => !!image);

  const blocks: Record<HomeBlockId, ReactNode> = {
    hero: (
      <section id="hero" className="relative overflow-hidden">
        <ZoomableImage src={heroImage} alt={heroAlt} loading="eager" showHint={false} className="absolute inset-0 h-full w-full" imageClassName="hero-photo h-full w-full object-cover" imageStyle={{ objectPosition: heroPosition }} />
        <div className="hero-glow pointer-events-none absolute inset-0" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#05080a] via-[#05080a]/70 to-transparent" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05080a] via-transparent to-[#05080a]/40" />
        <div className="pointer-events-none relative mx-auto max-w-[1280px] px-4 pt-14 md:px-6 md:pt-20">
          <div className="pointer-events-auto max-w-xl">
            <h1 className="hero-title font-game text-[28px] font-extrabold leading-[1.15] tracking-tight sm:text-4xl md:text-5xl">
              Больше, чем
              <br />
              просто комната
            </h1>
            <p className="mt-5 max-w-md text-base leading-snug text-zinc-200 md:text-lg">
              Проектируем, создаём и настраиваем игровые пространства под ключ. Дизайн. Ремонт. Технологии. Эмоции.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-5">
              <button onClick={openRequest} className="btn-neon flex items-center gap-3 rounded-xl px-6 py-4 text-sm">
                Создать свой setup <ArrowRight size={18} />
              </button>
            </div>
            <div role="radiogroup" aria-label="Сцена света в комнате" className="mt-6 flex flex-wrap gap-2.5">
              {SCENES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  role="radio"
                  aria-checked={scene === s.id}
                  onClick={() => setScene(s.id)}
                  title={`Включить сцену «${s.label}»`}
                  className="scene-chip"
                  style={{ ["--chip-color" as string]: s.color }}
                >
                  <span className="scene-dot" aria-hidden="true" />
                  {s.label}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-28 hidden text-right lg:absolute lg:right-6 lg:top-14 lg:mt-0 lg:block">
            <div className="font-script text-3xl leading-7 text-zinc-100 -rotate-6">
              Твоё пространство.
              <br />
              Твои правила.
            </div>
            <div className="mt-1 text-[10px] tracking-widest text-zinc-400">GSETUP</div>
          </div>

          <div className="pointer-events-auto mt-10 flex flex-col items-stretch gap-6 pb-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="grid grid-cols-4 gap-4 sm:grid-cols-8 lg:flex lg:flex-wrap lg:gap-7">
              {QUICK.map((q) => (
                <div key={q.label} className="flex w-full flex-col items-center gap-2 text-center text-[10px] leading-tight text-zinc-300 lg:w-auto">
                  <q.icon size={26} style={{ color: "var(--scene)" }} strokeWidth={1.5} />
                  {q.label}
                </div>
              ))}
            </div>
            <div
              className="grid grid-cols-3 gap-4 rounded-2xl border bg-black/50 px-6 py-4 backdrop-blur"
              style={{ borderColor: "color-mix(in srgb, var(--scene) 45%, transparent)", boxShadow: "0 0 30px color-mix(in srgb, var(--scene) 14%, transparent)" }}
            >
              {stats.map((s) => (
                <div key={s.id}>
                  <div className="font-game text-xl font-bold md:text-2xl" style={{ color: "var(--scene)" }}>
                    <span className="text-white">{s.number}</span>
                    {s.suffix}
                  </div>
                  <div className="mt-1 max-w-[110px] text-[10px] leading-tight text-zinc-400">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="led-strip relative" aria-hidden="true" />
      </section>
    ),
    solutions: (
      <section id="solutions" className="mx-auto max-w-[1280px] scroll-mt-20 px-4 py-8 md:px-6">
        <SectionTitle title="Наши решения" sub="От идеи до полного результата" link="Зоны подсветки" to="/zones" />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
          {solutions.map((s, index) => (
            <article
              key={s.id}
              className="card group relative block overflow-hidden transition hover:border-neon/60 hover:shadow-[0_0_30px_rgba(145,239,77,0.15)]"
            >
              <ZoomableImage
                src={s.image}
                alt={s.title}
                gallery={solutionGallery}
                index={index}
                className="aspect-[4/3.6] w-full overflow-hidden"
                imageClassName="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="led-edge" aria-hidden="true" />
              <Link to={s.to || "/catalog"} className="relative flex items-end justify-between gap-2 p-3.5">
                <div>
                  <div className="font-game text-[12px] font-semibold leading-snug">{s.title}</div>
                  <p className="mt-1.5 text-[11px] leading-snug text-zinc-400">{s.text}</p>
                </div>
                <span className="scene-arrow grid h-8 w-8 shrink-0 place-items-center rounded-full">
                  <ArrowRight size={14} />
                </span>
              </Link>
            </article>
          ))}
        </div>
      </section>
    ),
    system: <SystemExperience />,
    design: (
      <section id="design" className="scroll-mt-20 bg-gradient-to-b from-[#080d0f] to-[#05080a]">
        <div className="mx-auto grid max-w-[1280px] items-center gap-4 px-4 md:px-6 lg:grid-cols-[1fr_280px_1.25fr]">
          <div className="py-8">
            <h2 className="font-game text-2xl font-bold leading-tight tracking-tight md:text-[28px]">
              Проектирование
              <br />
              игровых пространств
            </h2>
            <div className="mt-3 text-sm text-zinc-400">Профессиональный дизайн. Точные чертежи. Реальный результат.</div>
            <p className="mt-4 max-w-sm text-sm leading-snug text-zinc-300">
              Проектирование выполняется дизайнером интерьера с высшим профильным образованием — Евгенией Молостовой.
            </p>
            <div className="mt-6 flex items-center gap-6">
              <button onClick={openRequest} className="btn-neon flex items-center gap-3 rounded-xl px-6 py-4 text-xs">
                Заказать проект <ArrowRight size={16} />
              </button>
              <div className="hidden sm:block">
                <div className="font-script text-3xl text-zinc-300">E. Molostova</div>
                <div className="text-[10px] font-semibold uppercase text-zinc-300">Евгения Молостова</div>
                <div className="text-[9px] uppercase text-zinc-500">Дизайнер интерьера</div>
              </div>
            </div>
          </div>

          <ZoomableImage
            src={assetUrl("/images/designer.jpg")}
            alt="Евгения Молостова, дизайнер интерьера"
            className="relative mx-auto h-[340px] w-[280px] self-end lg:h-[380px]"
            imageClassName="h-full w-full object-cover object-top [mask-image:linear-gradient(to_right,transparent,black_20%,black_80%,transparent)]"
          />

          <div className="py-6">
            <div className="grid grid-cols-2 gap-3 text-[11px] text-zinc-300 sm:grid-cols-4">
              {DESIGN_GALLERY.map((image, index) => (
                <figure key={image.src} className={index === 0 ? "col-span-2 sm:col-span-4" : "col-span-1"}>
                  <ZoomableImage
                    {...image}
                    gallery={DESIGN_GALLERY}
                    index={index}
                    className={`design-tile w-full overflow-hidden rounded-lg ${index === 0 ? "aspect-[21/9]" : "aspect-[4/3]"}`}
                    imageClassName="h-full w-full object-cover"
                  />
                  <figcaption className="mt-1.5 leading-tight">{image.alt.split(":")[0]}</figcaption>
                </figure>
              ))}
            </div>
            <div className="mt-4 text-right">
              <Link to="/design" className="inline-flex items-center gap-2 text-[11px] font-bold uppercase scene-link hover:underline">
                Подробнее о проектировании <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    ),
    projects: projects.length > 0 && (
        <section id="projects" className="mx-auto max-w-[1280px] scroll-mt-20 px-4 py-8 md:px-6">
          <SectionTitle title="Наши проекты" sub="Игровые комнаты. Рабочие места. Умные интерьеры." link="Смотреть все проекты" to="/projects" />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
            {projects.map((p, index) => {
              const cover = p.gallery[0];
              if (!cover) return null;
              return (
                <article
                  key={p.id}
                  className={`card group relative overflow-hidden ${
                    index === projects.length - 1 && projects.length % 2 === 1
                      ? "col-span-2 aspect-[8/3.3] md:col-span-1 md:aspect-[4/3.3]"
                      : "aspect-[4/3.3]"
                  }`}
                >
                  <ZoomableImage
                    src={cover.src}
                    alt={cover.alt || p.title}
                    gallery={projectGallery}
                    index={index}
                    className="h-full w-full"
                    imageStyle={{ objectPosition: p.coverPosition || "center" }}
                    imageClassName="h-full w-full scale-110 object-cover transition duration-500 group-hover:scale-125"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent" />
                  <Link to={`/projects/${p.slug}`} className="absolute inset-x-0 bottom-0 flex items-end justify-between p-3 pb-3.5">
                    <div>
                      <div className="font-game text-[11px] font-semibold leading-snug sm:text-[13px]">{p.title}</div>
                      <div className="mt-0.5 text-[11px] leading-tight text-zinc-300">{p.subtitle}</div>
                    </div>
                    <span className="scene-arrow grid h-8 w-8 shrink-0 place-items-center rounded-full">
                      <ArrowRight size={14} />
                    </span>
                  </Link>
                  <div className="led-edge pointer-events-none absolute inset-x-0 bottom-0" aria-hidden="true" />
                </article>
              );
            })}
          </div>
        </section>
    ),
    process: (
      <section id="process" className="mx-auto max-w-[1280px] scroll-mt-20 px-4 py-6 md:px-6">
        <SectionTitle title="Как мы работаем" sub="Просто. Прозрачно. Надёжно." />
        <div className="card scrollbar-thin flex items-center gap-2 overflow-x-auto px-4 py-4">
          {STEPS.map((s, i) => (
            <div key={s.label} className="flex min-w-[130px] flex-1 items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-neon text-neon">
                <s.icon size={17} />
              </span>
              <div>
                <div className="font-display text-sm font-bold">0{i + 1}</div>
                <div className="text-[11px] leading-tight text-zinc-300">{s.label}</div>
              </div>
              {i < STEPS.length - 1 && <div className="hidden h-px flex-1 bg-gradient-to-r from-neon/40 to-transparent xl:block" />}
            </div>
          ))}
          <ChevronRight className="shrink-0 text-zinc-400" />
        </div>
      </section>
    ),
    mount: mount.length > 0 && (
        <section id="mount" className="mx-auto max-w-[1280px] scroll-mt-20 px-4 py-8 md:px-6">
          <SectionTitle
            title="Монтаж оборудования"
            sub="Профессиональная установка, скрытые трассы и гарантия 2 года"
            link="Все расценки на монтаж"
            to="/mounting"
          />

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {mount.slice(0, 4).map((m) => (
              <div key={m.id} className="card flex flex-col justify-between p-4 transition hover:border-neon/50">
                <div>
                  <div className="font-display text-[13px] font-extrabold uppercase leading-snug">{m.name}</div>
                  <div className="mt-2.5 flex items-baseline gap-1.5">
                    <span className="font-display text-xl font-black text-neon">{m.price}</span>
                    {m.unit && <span className="text-[11px] text-zinc-400">{m.unit}</span>}
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-zinc-400">{m.description}</p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-line/60 pt-2 text-[11px]">
                  <span className="text-zinc-500">Гарантия 2 года</span>
                  <Link to="/mounting" className="inline-flex items-center gap-1 font-bold text-neon hover:underline">
                    Подробнее <ArrowRight size={12} />
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {/* Compact Banner / Direct CTA to Mounting Page & Calculator */}
          <div className="card mt-4 flex flex-col items-start justify-between gap-4 border-neon/30 bg-gradient-to-r from-[#0c1f13] via-[#07110b] to-[#0c1f13] p-5 sm:flex-row sm:items-center">
            <div>
              <div className="font-display text-sm font-extrabold uppercase text-white sm:text-base">
                Нужен точный расчёт сметы на ваше помещение?
              </div>
              <p className="mt-1 text-xs text-zinc-400">
                Откройте страницу монтажа: полный прайс-лист по каталогу и автоматический онлайн-калькулятор.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2.5">
              <Link to="/mounting" className="btn-neon flex items-center gap-2 rounded-xl px-5 py-3 text-xs">
                Все расценки на монтаж <ArrowRight size={14} />
              </Link>
              <Link to="/mounting#calculator" className="btn-outline flex items-center gap-2 rounded-xl px-5 py-3 text-xs">
                Онлайн-калькулятор
              </Link>
            </div>
          </div>
        </section>
    ),
    contacts: (
      <section id="contacts" className="mt-8 scroll-mt-20 border-y border-white/5 bg-gradient-to-r from-[#07110b] via-[#05080a] to-[#07110b]">
        <div className="mx-auto flex max-w-[1280px] flex-col items-center gap-6 px-4 py-8 md:px-6 lg:flex-row lg:justify-between">
          <div className="text-[11px] uppercase leading-tight text-zinc-400">
            Не откладывай
            <br />
            пространство мечты
          </div>
          <h2 className="font-game text-center text-xl font-bold leading-snug tracking-tight md:text-2xl lg:text-left">
            Напишите нам
            <br />
            и получите бесплатную консультацию
          </h2>
          <button onClick={openRequest} className="btn-neon flex items-center gap-3 rounded-xl px-7 py-4 text-sm">
            Связаться <ArrowRight size={18} />
          </button>
          <div className="flex items-center gap-7 text-center text-[11px] text-zinc-300">
            <a href={CONFIG.telegram} target="_blank" rel="noreferrer" className="flex flex-col items-center gap-1 hover:text-neon">
              <Send size={26} className="text-neon" /> Telegram
            </a>
            <a href={CONFIG.whatsapp} target="_blank" rel="noreferrer" className="flex flex-col items-center gap-1 hover:text-neon">
              <MessageCircle size={26} className="text-neon" /> WhatsApp
            </a>
            <a href={CONFIG.phone} className="flex flex-col items-center gap-1 hover:text-neon">
              <Phone size={26} className="text-neon" /> Звонок
            </a>
          </div>
        </div>
      </section>
    ),
    brands: <BrandCarousel />,
    catalog: <HomeCatalog />,
  };

  return (
    <main data-scene={scene}>
      {normalizeHomeBlocks(db.homeBlocks).filter((block) => !block.hidden).map((block) => (
        <Fragment key={block.id}>{blocks[block.id]}</Fragment>
      ))}
    </main>
  );
}
