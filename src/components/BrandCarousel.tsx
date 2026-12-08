import { useCallback, useEffect, useId, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { Link } from "react-router-dom";
import { type BrandCarouselSettings, type GamingBrand } from "../data/brands";
import { useDB } from "../store";

export default function BrandCarousel({ settings: previewSettings, sectionId = "brands" }: {
  settings?: BrandCarouselSettings;
  sectionId?: string;
}) {
  const db = useDB();
  const settings = previewSettings || db.brandCarousel;
  const brands = [...settings.items].filter((brand) => !brand.hidden).sort((a, b) => (a.order || 0) - (b.order || 0));
  const titleId = useId();
  const railRef = useRef<HTMLUListElement>(null);
  const animationRef = useRef<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [inView, setInView] = useState(false);
  const [hasOverflow, setHasOverflow] = useState(false);
  const [visible, setVisible] = useState(() => document.visibilityState === "visible");
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setReducedMotion(media.matches);
    const updateVisibility = () => setVisible(document.visibilityState === "visible");
    media.addEventListener("change", updateMotion);
    document.addEventListener("visibilitychange", updateVisibility);
    return () => {
      media.removeEventListener("change", updateMotion);
      document.removeEventListener("visibilitychange", updateVisibility);
    };
  }, []);

  const stopAnimation = useCallback(() => {
    if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
    animationRef.current = null;
    if (railRef.current) railRef.current.style.scrollSnapType = "";
  }, []);

  useEffect(() => () => stopAnimation(), [stopAnimation]);
  useEffect(() => { setPaused(false); }, [settings.autoplay]);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const updateOverflow = () => setHasOverflow(rail.scrollWidth > rail.clientWidth + 2);
    updateOverflow();
    const resizeObserver = new ResizeObserver(updateOverflow);
    resizeObserver.observe(rail);
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.1 });
    observer.observe(rail);
    return () => { resizeObserver.disconnect(); observer.disconnect(); };
  }, [brands.length]);

  const advance = useCallback((direction: number) => {
    const rail = railRef.current;
    if (!rail || !rail.firstElementChild) return;
    const max = rail.scrollWidth - rail.clientWidth;
    if (max <= 0) return;
    const gap = parseFloat(getComputedStyle(rail).columnGap) || 0;
    const step = rail.firstElementChild.getBoundingClientRect().width + gap;
    const atEnd = direction > 0 && rail.scrollLeft >= max - 2;
    const atStart = direction < 0 && rail.scrollLeft <= 2;
    const destination = atEnd ? 0 : atStart ? max : Math.max(0, Math.min(max, rail.scrollLeft + direction * step));
    stopAnimation();
    if (reducedMotion || settings.transitionMs === 0) {
      rail.scrollLeft = destination;
      return;
    }
    const origin = rail.scrollLeft;
    const started = performance.now();
    rail.style.scrollSnapType = "none";
    // Native smooth scrolling has no configurable duration, so animate the rail directly.
    const frame = (time: number) => {
      const progress = Math.min(1, (time - started) / settings.transitionMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      rail.scrollLeft = origin + (destination - origin) * eased;
      if (progress < 1) animationRef.current = requestAnimationFrame(frame);
      else {
        animationRef.current = null;
        rail.style.scrollSnapType = "";
      }
    };
    animationRef.current = requestAnimationFrame(frame);
  }, [reducedMotion, settings.transitionMs, stopAnimation]);

  useEffect(() => {
    if (!settings.autoplay || paused || (settings.pauseOnHover && hovered) || focused || !visible || !inView || !hasOverflow || reducedMotion) return;
    const timer = window.setInterval(() => advance(settings.direction === "backward" ? -1 : 1), settings.intervalMs);
    return () => window.clearInterval(timer);
  }, [advance, paused, hovered, focused, visible, inView, hasOverflow, reducedMotion, settings.autoplay, settings.pauseOnHover, settings.direction, settings.intervalMs]);

  const manualAdvance = (direction: number) => {
    setPaused(true);
    advance(direction);
  };

  if (!brands.length) return null;

  return (
    <section
      id={sectionId}
      aria-labelledby={titleId}
      aria-roledescription="карусель"
      className="border-b border-line bg-[#060a0c] py-8 sm:py-10"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
      }}
    >
      <div className="mx-auto max-w-[1280px] px-4 md:px-6">
        <div className="flex items-start justify-between gap-5">
          <div>
            <h2 id={titleId} className="font-display text-xl font-extrabold uppercase tracking-tight sm:text-2xl">{settings.title}</h2>
            {settings.description && <p className="mt-2 text-xs leading-relaxed text-zinc-500">{settings.description}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button type="button" disabled={!hasOverflow} onClick={() => manualAdvance(-1)} className="brand-carousel-control disabled:opacity-30" aria-label="Предыдущие бренды"><ChevronLeft size={20} /></button>
            {settings.autoplay && !reducedMotion && hasOverflow && <button type="button" onClick={() => setPaused((current) => !current)} className="brand-carousel-control" aria-label={paused ? "Включить автопрокрутку брендов" : "Приостановить автопрокрутку брендов"} aria-pressed={!paused}>{paused ? <Play size={15} /> : <Pause size={15} />}</button>}
            <button type="button" disabled={!hasOverflow} onClick={() => manualAdvance(1)} className="brand-carousel-control disabled:opacity-30" aria-label="Следующие бренды"><ChevronRight size={20} /></button>
          </div>
        </div>

        <ul
          ref={railRef}
          className="brand-carousel-rail mt-6 flex snap-x snap-mandatory gap-5 overflow-x-auto overscroll-x-contain py-2 sm:gap-8"
          aria-label="Игровые бренды. Используйте стрелки или прокрутку."
          onTouchStart={() => { stopAnimation(); setPaused(true); }}
          onWheel={() => { stopAnimation(); setPaused(true); }}
          onKeyDown={(event) => {
            if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
              event.preventDefault();
              manualAdvance(event.key === "ArrowRight" ? 1 : -1);
            }
          }}
        >
          {brands.map((brand) => (
            <li key={brand.id} className="w-[180px] shrink-0 snap-start sm:w-[212px]">
              <BrandLink brand={brand} />
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[10px] text-zinc-600">Названия брендов приведены для знакомства с оборудованием, без заявления об официальном партнёрстве.</p>
      </div>
    </section>
  );
}

function BrandLink({ brand }: { brand: GamingBrand }) {
  const [brokenImage, setBrokenImage] = useState(false);
  useEffect(() => { setBrokenImage(false); }, [brand.image]);
  const className = "group flex h-24 flex-col items-center justify-center text-zinc-400 transition-colors duration-300 hover:text-neon focus-visible:text-neon focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon";
  const content = <>
    {brand.image && !brokenImage
      ? <img src={brand.image} alt={brand.name} onError={() => setBrokenImage(true)} className="h-12 max-w-[165px] object-contain transition-transform duration-300 group-hover:-translate-y-0.5 motion-reduce:transform-none" />
      : <span className={`block transition-transform duration-300 group-hover:-translate-y-0.5 motion-reduce:transform-none ${brand.lettering}`}>{brand.wordmark || brand.name}</span>}
    {brand.subtitle && <span className="mt-1 text-[8px] font-semibold uppercase tracking-[0.2em] text-zinc-600">{brand.subtitle}</span>}
  </>;
  if (!brand.url) return <div className={className}>{content}</div>;
  if (brand.url.startsWith("/")) return <Link to={brand.url} aria-label={brand.name} className={className}>{content}</Link>;
  return <a href={brand.url} target="_blank" rel="noreferrer noopener" aria-label={`Открыть сайт ${brand.name} в новой вкладке`} className={className}>{content}</a>;
}