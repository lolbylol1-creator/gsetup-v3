import { useEffect } from "react";
import { ArrowLeft, ArrowRight, Check, Ruler } from "lucide-react";
import { Link } from "react-router-dom";
import { ZoomableImage } from "../components/ImageViewer";
import { useDB } from "../store";

const openRequest = () => window.dispatchEvent(new Event("gsetup:request"));

export default function Design() {
  const db = useDB();
  const design = db.design;
  const gallery = design.gallery?.length ? design.gallery : [];

  useEffect(() => {
    const previous = document.title;
    document.title = "Стоимость проектирования - GSETUP";
    return () => { document.title = previous; };
  }, []);

  return (
    <main>
      {/* Header */}
      <section className="border-b border-line bg-gradient-to-b from-[#0a1410] to-[#05080a]">
        <div className="mx-auto max-w-[1280px] px-4 py-8 md:px-6 md:py-12">
          <nav className="text-xs text-zinc-500" aria-label="Навигационная цепочка">
            <Link to="/" className="hover:text-neon">Главная</Link> / <span className="text-zinc-300">Проектирование</span>
          </nav>
          <div className="mt-5 grid items-start gap-6 lg:grid-cols-[1.15fr_1fr]">
            <div>
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-neon">
                <Ruler size={15} /> Проектное бюро GSETUP
              </div>
              <h1 className="font-display mt-3 text-3xl font-black uppercase leading-tight md:text-5xl">
                {design.title}
              </h1>
              <p className="font-display mt-2 text-base font-bold uppercase text-zinc-300 md:text-xl">{design.lead}</p>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-zinc-400">{design.intro}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button onClick={openRequest} className="btn-neon flex items-center gap-3 rounded-xl px-7 py-4 text-xs">
                  Заказать проект <ArrowRight size={17} />
                </button>
                <Link to="/mounting#calculator" className="btn-outline flex items-center gap-2 rounded-xl px-6 py-4 text-xs">
                  Калькулятор под ключ
                </Link>
                <Link to="/projects" className="btn-outline flex items-center gap-2 rounded-xl px-6 py-4 text-xs">
                  Смотреть проекты
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {gallery.slice(0, 3).map((image, i) => (
                <div key={i} className={i === 0 ? "col-span-3" : "col-span-3 sm:col-span-1"}>
                  <ZoomableImage
                    src={image.src}
                    alt={image.alt}
                    gallery={gallery}
                    index={i}
                    className={`w-full overflow-hidden rounded-lg ${i === 0 ? "aspect-[16/8]" : "aspect-[4/3]"}`}
                    imageClassName="h-full w-full object-cover"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Tiers */}
      <section className="mx-auto max-w-[1280px] px-4 py-10 md:px-6 md:py-14">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-display text-2xl font-extrabold uppercase md:text-3xl">Стоимость пакетов</h2>
          <span className="text-[11px] uppercase tracking-wider text-zinc-500">Цена фиксируется после замера</span>
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          {design.tiers.map((tier) => (
            <div
              key={tier.id}
              className={`card relative flex flex-col p-6 ${tier.popular ? "border-neon shadow-[0_0_40px_rgba(145,239,77,0.12)]" : ""}`}
            >
              {tier.popular && (
                <span className="absolute -top-3 left-6 rounded-full bg-neon px-3 py-1 text-[10px] font-bold uppercase text-black">
                  Часто выбирают
                </span>
              )}
              <h3 className="font-display text-xl font-extrabold uppercase">{tier.name}</h3>
              <div className="mt-4 flex flex-wrap items-baseline gap-2">
                <span className="font-display text-3xl font-black text-neon">{tier.price}</span>
                <span className="text-xs text-zinc-400">{tier.duration}</span>
              </div>
              <ul className="mt-5 space-y-2.5 border-t border-line pt-4 text-sm text-zinc-300">
                {tier.includes.map((item, i) => (
                  <li key={i} className="flex gap-2.5">
                    <Check size={15} className="mt-0.5 shrink-0 text-neon" />
                    {item}
                  </li>
                ))}
              </ul>
              <button
                onClick={openRequest}
                className={`mt-6 rounded-xl py-3.5 text-xs ${tier.popular ? "btn-neon" : "btn-outline"}`}
              >
                Заказать «{tier.name}»
              </button>
            </div>
          ))}
        </div>
        {design.note && <p className="mt-4 text-[11px] leading-relaxed text-zinc-500">{design.note}</p>}
      </section>

      {/* Sections of the project */}
      <section className="border-y border-line bg-[#070c0e]">
        <div className="mx-auto max-w-[1280px] px-4 py-10 md:px-6 md:py-14">
          <h2 className="font-display mb-2 text-2xl font-extrabold uppercase md:text-3xl">Что входит в проект</h2>
          <p className="mb-6 max-w-2xl text-sm text-zinc-400">
            Проектные разделы, по которым ведётся закупка и монтаж оборудования.
          </p>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {design.sections.map((section, index) => (
              <article key={section.id} className="card overflow-hidden">
                <ZoomableImage
                  src={section.image}
                  alt={section.title}
                  className="aspect-[16/9] w-full bg-white/5"
                  imageClassName="h-full w-full object-cover"
                />
                <div className="p-5">
                  <div className="flex items-center gap-3">
                    <span className="font-display text-sm font-black text-neon">0{index + 1}</span>
                    <h3 className="font-display text-[15px] font-extrabold uppercase">{section.title}</h3>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-400">{section.text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Gallery */}
      {gallery.length > 0 && (
        <section className="mx-auto max-w-[1280px] px-4 py-10 md:px-6 md:py-14">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-display text-2xl font-extrabold uppercase md:text-3xl">Примеры листов проекта</h2>
            <span className="text-[11px] uppercase text-zinc-500">Нажмите, чтобы открыть на весь экран</span>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            {gallery.map((image, i) => (
              <ZoomableImage
                key={i}
                src={image.src}
                alt={image.alt}
                gallery={gallery}
                index={i}
                className="aspect-[4/3] w-full overflow-hidden rounded-lg bg-white/5"
                imageClassName="h-full w-full object-cover"
              />
            ))}
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="border-t border-line bg-gradient-to-r from-[#07110b] via-[#05080a] to-[#07110b]">
        <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-6 px-4 py-10 md:px-6 lg:flex-row lg:items-center">
          <div>
            <h2 className="font-display text-2xl font-extrabold uppercase md:text-3xl">Начнём с бесплатного замера</h2>
            <p className="mt-2 max-w-xl text-sm text-zinc-400">
              Обсудим помещение, подготовим расчёт стоимости и покажем направление ещё до заключения договора.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button onClick={openRequest} className="btn-neon flex items-center gap-3 rounded-xl px-7 py-4 text-sm">
              Заказать проект <ArrowRight size={17} />
            </button>
            <Link to="/" className="btn-outline flex items-center gap-2 rounded-xl px-6 py-4 text-xs">
              <ArrowLeft size={16} /> На главную
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
