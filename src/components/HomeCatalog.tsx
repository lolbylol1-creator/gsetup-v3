import { assetUrl } from "../utils/assets";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useDB } from "../store";

const CATEGORY_IDS = ["govee", "yeelight", "pc", "yandex", "cob-strips", "led-profiles"];

export default function HomeCatalog() {
  const db = useDB();
  const visibleProducts = db.products.filter((product) => !product.hidden);
  const categories = CATEGORY_IDS.flatMap((id) => {
    const category = db.categories.find((item) => item.id === id);
    const count = visibleProducts.filter((product) => product.categoryId === id).length;
    return category && count ? [{ ...category, count }] : [];
  });

  return (
    <section id="catalog" className="catalog-showcase group relative isolate scroll-mt-24 overflow-hidden border-y border-line bg-[#060c0e]">
      <img src={assetUrl("/images/sol-workspace.jpg")} alt="Игровое рабочее место с RGB-подсветкой и оборудованием" loading="lazy" decoding="async" className="catalog-scene pointer-events-none absolute inset-0 -z-20 h-full w-full object-cover object-[70%_center]" />
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(4,9,11,0.98)_0%,rgba(4,9,11,0.92)_33%,rgba(4,9,11,0.38)_70%,rgba(4,9,11,0.15)_100%)]" />
      <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-[#050b0d] via-transparent to-transparent" />
      <div className="mx-auto max-w-[1280px] px-4 pb-9 pt-12 md:px-6 md:pb-12 md:pt-16">
        <div className="max-w-xl pb-12 md:pb-20">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-neon">GSETUP / оборудование для вашего пространства</p>
          <h2 className="font-display mt-4 text-3xl font-black uppercase leading-[1.08] tracking-tight sm:text-4xl md:text-5xl">Каталог<br /><span className="text-neon">оборудования</span></h2>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-zinc-300">От первой светодиодной ленты до полного игрового сетапа. Выберите оборудование, а мы поможем собрать его в одну систему.</p>
          <div className="mt-7 flex flex-wrap items-center gap-5">
            <Link to="/catalog" className="btn-neon inline-flex items-center gap-4 rounded-lg px-6 py-3.5 text-xs">Выбрать оборудование <ArrowRight size={18} className="transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transform-none" /></Link>
            <Link to="/mounting#calculator" className="inline-flex items-center gap-2 text-xs text-zinc-300 hover:text-neon">Рассчитать с монтажом <ArrowRight size={15} /></Link>
          </div>
        </div>

        {categories.length > 0 && (
          <nav aria-label="Категории оборудования" className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => (
              <Link key={category.id} to={`/catalog?cat=${category.id}`} className="catalog-category flex items-center justify-between gap-3 border-b border-white/15 py-4 text-zinc-200 transition-colors hover:border-neon hover:text-neon focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon">
                <span className="font-display text-sm font-bold">{category.name}</span>
                <span className="flex shrink-0 items-center gap-4"><span className="text-[10px] text-zinc-500">{category.count} поз.</span><ArrowRight size={17} /></span>
              </Link>
            ))}
          </nav>
        )}
      </div>
    </section>
  );
}