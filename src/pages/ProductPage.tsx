import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Check, ExternalLink, Plus } from "lucide-react";
import { fmtPrice, selectionActions, useDB, useSelection } from "../store";
import ProductCard, { ProductImage } from "../components/ProductCard";
import { ZoomableImage } from "../components/ImageViewer";
import { isSafeHttpUrl } from "../utils/url";

function setMeta(name: string, content: string) {
  let node = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  if (!node) {
    node = document.createElement("meta");
    node.name = name;
    document.head.appendChild(node);
  }
  node.content = content;
}

function setProperty(property: string, content: string) {
  let node = document.head.querySelector<HTMLMetaElement>(`meta[property="${property}"]`);
  if (!node) {
    node = document.createElement("meta");
    node.setAttribute("property", property);
    document.head.appendChild(node);
  }
  node.content = content;
}

export default function ProductPage() {
  const { id } = useParams();
  const db = useDB();
  const sel = useSelection();
  const p = db.products.find((x) => x.id === id);
  const [img, setImg] = useState(0);

  useEffect(() => setImg(0), [id]);

  useEffect(() => {
    if (!p) {
      const title = "Товар не найден — GSETUP";
      const description = "Запрошенный товар не найден в каталоге GSETUP. Вернитесь в каталог, чтобы выбрать оборудование.";
      document.title = title;
      setMeta("description", description);
      setProperty("og:title", title);
      setProperty("og:description", description);
      setMeta("twitter:title", title);
      setMeta("twitter:description", description);
      return;
    }
    const title = p.seoTitle || `${p.name} — GSETUP`;
    const description = p.seoDesc || p.short || `${p.name} — каталог оборудования GSETUP.`;
    document.title = title;
    setMeta("description", description);
    setProperty("og:title", title);
    setProperty("og:description", description);
    setMeta("twitter:title", title);
    setMeta("twitter:description", description);
    // При переходе на другой маршрут компонент SEO заново выставит title/description страницы.
  }, [p]);

  if (!p || (p.hidden && !sessionStorage.getItem("gsetup-admin"))) {
    return (
      <main className="mx-auto max-w-[1280px] px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-black">Товар не найден</h1>
        <Link to="/catalog" className="btn-neon mt-6 inline-block rounded-lg px-6 py-3 text-xs">
          В каталог
        </Link>
      </main>
    );
  }
  const cat = db.categories.find((c) => c.id === p.categoryId);
  const inSel = sel.includes(p.id);
  const similar = db.products.filter((x) => x.categoryId === p.categoryId && x.id !== p.id && !x.hidden).slice(0, 3);
  const gallery = p.images.map((src, index) => ({ src, alt: `${p.name} - фото ${index + 1}` }));
  const selectedImageIndex = Math.min(img, Math.max(0, gallery.length - 1));

  return (
    <main className="mx-auto max-w-[1280px] px-4 py-8 md:px-6">
      <div className="text-xs text-zinc-500">
        <Link to="/" className="hover:text-neon">Главная</Link> / <Link to="/catalog" className="hover:text-neon">Каталог</Link>
        {cat && <> / <Link to={`/catalog?cat=${cat.id}`} className="hover:text-neon">{cat.name}</Link></>}
      </div>

      <div className="mt-5 grid gap-8 lg:grid-cols-2">
        <div>
          <div className="card aspect-[4/3] overflow-hidden">
            {p.images.length ? (
              <ZoomableImage {...gallery[selectedImageIndex]} gallery={gallery} index={selectedImageIndex} loading="eager" className="h-full w-full" />
            ) : (
              <ProductImage p={p} className="h-full w-full" />
            )}
          </div>
          {p.images.length > 1 && (
            <div className="mt-3 flex gap-2">
              {p.images.map((s, i) => (
                <button
                  key={i}
                  onClick={() => setImg(i)}
                  aria-label={`Показать фото ${i + 1}`}
                  className={`h-16 w-20 overflow-hidden rounded-lg border ${i === selectedImageIndex ? "border-neon" : "border-white/10"}`}
                >
                  <img src={s} className="h-full w-full object-cover" alt="" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-neon">{p.brand}</div>
          <h1 className="font-display mt-1 text-3xl font-black leading-tight">{p.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-zinc-400">
            {p.sku && <span>Артикул: <b className="text-zinc-200">{p.sku}</b></span>}
            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${p.inStock ? "bg-neon/90 text-black" : "bg-zinc-800 text-zinc-300"}`}>
              {p.inStock ? "В наличии" : "Под заказ"}
            </span>
            {p.hidden && <span className="rounded-full bg-yellow-500/20 px-2.5 py-0.5 text-[11px] text-yellow-300">Скрыт</span>}
          </div>

          <div className="font-display mt-5 text-4xl font-black">{fmtPrice(p.price)}</div>
          {p.short && <p className="mt-4 text-zinc-300">{p.short}</p>}

          <div className="mt-4 flex flex-wrap gap-2 text-xs">
            {p.length && <span className="rounded-md border border-white/10 px-2.5 py-1">Длина: {p.length}</span>}
            {p.type && <span className="rounded-md border border-white/10 px-2.5 py-1">{p.type}</span>}
            {p.matter && <span className="rounded-md border border-neon/40 px-2.5 py-1 text-neon">Matter</span>}
          </div>

          {p.compat.length > 0 && (
            <div className="mt-5">
              <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-zinc-500">Совместимость</div>
              <div className="flex flex-wrap gap-2">
                {p.compat.map((c) => (
                  <span key={c} className="flex items-center gap-1 rounded-md bg-white/5 px-2.5 py-1 text-xs text-zinc-200">
                    <Check size={12} className="text-neon" /> {c}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="mt-7 flex flex-wrap gap-3">
            <button
              onClick={() => {
                if (!inSel) selectionActions.toggle(p.id);
                window.dispatchEvent(new Event("gsetup:request"));
              }}
              className="btn-neon rounded-xl px-7 py-4 text-xs"
            >
              Запросить подбор
            </button>
            <button
              onClick={() => selectionActions.toggle(p.id)}
              className="btn-outline flex items-center gap-2 rounded-xl px-6 py-4 text-xs"
            >
              {inSel ? <Check size={14} /> : <Plus size={14} />} {inSel ? "В подборке" : "Добавить в подборку"}
            </button>
          </div>
          {isSafeHttpUrl(p.manufacturerUrl) && (
            <a href={p.manufacturerUrl.trim()} target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-2 text-xs text-zinc-400 hover:text-neon">
              <ExternalLink size={14} /> Страница производителя
            </a>
          )}
        </div>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        {p.description && (
          <div className="card p-6">
            <h2 className="font-display mb-3 text-lg font-extrabold uppercase">Описание</h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-zinc-300">{p.description}</p>
          </div>
        )}
        {p.specs.length > 0 && (
          <div className="card p-6">
            <h2 className="font-display mb-3 text-lg font-extrabold uppercase">Характеристики</h2>
            <dl className="divide-y divide-line text-sm">
              {p.specs.map((s, i) => (
                <div key={i} className="flex justify-between gap-4 py-2.5">
                  <dt className="text-zinc-500">{s.k}</dt>
                  <dd className="text-right text-zinc-200">{s.v}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>

      {p.tags.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-2">
          {p.tags.map((t) => (
            <span key={t} className="text-xs text-zinc-500">#{t}</span>
          ))}
        </div>
      )}

      {similar.length > 0 && (
        <section className="mt-12">
          <h2 className="font-display mb-4 text-xl font-extrabold uppercase">Похожие товары</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((s) => (
              <ProductCard key={s.id} p={s} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
