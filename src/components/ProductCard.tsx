import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Check, Plus } from "lucide-react";
import { fmtPrice, selectionActions, useDB, useSelection, type Product } from "../store";
import { ZoomableImage } from "./ImageViewer";
import EquipmentIllustration from "./EquipmentIllustration";

export function ProductImage({ p, className = "" }: { p: Product; className?: string }) {
  const db = useDB();
  const cat = db.categories.find((c) => c.id === p.categoryId);
  if (p.images[0]) return <img src={p.images[0]} alt={p.name} loading="lazy" className={`object-cover ${className}`} />;
  return (
    <div
      className={`grid place-items-center bg-[radial-gradient(circle_at_30%_20%,rgba(120,60,255,0.35),transparent_55%),radial-gradient(circle_at_80%_90%,rgba(145,239,77,0.25),transparent_50%),#0a1012] ${className}`}
    >
      {p.id.startsWith("equipment-") ? <EquipmentIllustration type={p.type} brand={p.brand} /> : <div className="text-center">
        <div className="text-5xl drop-shadow-[0_0_14px_rgba(145,239,77,0.6)]">{cat?.emoji || "📦"}</div>
        <div className="font-display mt-2 text-[10px] font-bold uppercase tracking-widest text-white/50">{p.brand}</div>
      </div>}
    </div>
  );
}

export default function ProductCard({ p }: { p: Product }) {
  const sel = useSelection();
  const inSel = sel.includes(p.id);
  return (
    <div className="card group flex flex-col overflow-hidden transition hover:border-neon/50 hover:shadow-[0_0_30px_rgba(145,239,77,0.12)]">
      <div className="relative aspect-[4/3] overflow-hidden">
        {p.images.length ? (
          <ZoomableImage
            src={p.images[0]}
            alt={p.name}
            gallery={p.images.map((src, index) => ({ src, alt: `${p.name} - фото ${index + 1}` }))}
            className="h-full w-full"
            imageClassName="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <Link to={`/catalog/${p.id}`} className="block h-full w-full"><ProductImage p={p} className="h-full w-full transition duration-500 group-hover:scale-105" /></Link>
        )}
        <span
          className={`pointer-events-none absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
            p.inStock ? "bg-neon/90 text-black" : "bg-zinc-800 text-zinc-300"
          }`}
        >
          {p.inStock ? "В наличии" : "Под заказ"}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-neon">{p.brand}</div>
        <Link to={`/catalog/${p.id}`} className="font-display mt-1 text-[15px] font-bold leading-snug hover:text-neon">
          {p.name}
        </Link>
        {p.sku && <div className="mt-1 text-[11px] text-zinc-500">Арт. {p.sku}</div>}
        <p className="mt-2 line-clamp-2 text-xs text-zinc-400">{p.short}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {p.length && <Chip>{p.length}</Chip>}
          {p.matter && <Chip>Matter</Chip>}
          {p.chroma && <Chip>Razer Chroma</Chip>}
        </div>
        <div className="mt-auto pt-4">
          <div className="font-display text-xl font-extrabold">{fmtPrice(p.price)}</div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Link to={`/catalog/${p.id}`} className="btn-outline rounded-lg py-2.5 text-center text-[10px]">
              Подробнее
            </Link>
            <button
              onClick={() => selectionActions.toggle(p.id)}
              className={`flex items-center justify-center gap-1 rounded-lg py-2.5 text-[10px] ${
                inSel ? "border border-neon bg-neon/15 font-bold uppercase text-neon" : "btn-neon"
              }`}
            >
              {inSel ? <Check size={13} /> : <Plus size={13} />} {inSel ? "В подборке" : "В подборку"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const Chip = ({ children }: { children: ReactNode }) => (
  <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-zinc-300">{children}</span>
);
