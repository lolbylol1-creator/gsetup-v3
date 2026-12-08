export interface GamingBrand {
  id: string;
  name: string;
  wordmark: string;
  subtitle?: string;
  url: string;
  lettering: string;
  image?: string;
  hidden?: boolean;
  order?: number;
}

// Brand websites, not a claim of official partnership or authorised dealership.
export const GAMING_BRANDS: GamingBrand[] = [
  { id: "razer", name: "Razer", wordmark: "RAZER", url: "https://www.razer.com/", lettering: "font-display text-[28px] font-bold tracking-[0.14em]" },
  { id: "rog", name: "ASUS ROG", wordmark: "ROG", subtitle: "Republic of Gamers", url: "https://rog.asus.com/", lettering: "font-display text-[40px] font-black italic tracking-[-0.08em]" },
  { id: "corsair", name: "Corsair", wordmark: "CORSAIR", url: "https://www.corsair.com/", lettering: "font-display text-[23px] font-extrabold tracking-[0.08em]" },
  { id: "logitech", name: "Logitech G", wordmark: "logitech G", url: "https://www.logitechg.com/", lettering: "text-[29px] font-bold tracking-[-0.055em]" },
  { id: "msi", name: "MSI", wordmark: "msi", subtitle: "Gaming", url: "https://www.msi.com/", lettering: "font-display text-[42px] font-black italic tracking-[-0.04em]" },
  { id: "steelseries", name: "SteelSeries", wordmark: "steelseries", url: "https://steelseries.com/", lettering: "text-[27px] font-semibold tracking-[-0.06em]" },
  { id: "hyperx", name: "HyperX", wordmark: "HyperX", url: "https://hyperx.com/", lettering: "font-display text-[32px] font-extrabold italic tracking-[-0.06em]" },
  { id: "aorus", name: "AORUS", wordmark: "AORUS", url: "https://www.aorus.com/", lettering: "font-display text-[30px] font-black italic tracking-[0.05em]" },
  { id: "govee", name: "Govee", wordmark: "Govee", subtitle: "Smart Lighting", url: "https://us.govee.com/", lettering: "text-[34px] font-bold tracking-[-0.04em]" },
  { id: "yeelight", name: "Yeelight", wordmark: "yeelight", subtitle: "Gaming Lighting", url: "https://store.yeelight.com/", lettering: "text-[31px] font-semibold tracking-[-0.05em]" },
];

export interface BrandCarouselSettings {
  title: string;
  description: string;
  autoplay: boolean;
  intervalMs: number;
  transitionMs: number;
  pauseOnHover: boolean;
  direction: "forward" | "backward";
  items: GamingBrand[];
}

export const BRAND_LETTERING_STYLES = [
  { name: "Обычный", value: "text-[30px] font-semibold tracking-[-0.04em]" },
  { name: "Жирный", value: "font-display text-[28px] font-extrabold tracking-[0.04em]" },
  { name: "Курсив", value: "font-display text-[32px] font-black italic tracking-[-0.04em]" },
];

export const SEED_BRAND_CAROUSEL: BrandCarouselSettings = {
  title: "Бренды вашего сетапа",
  description: "Игровое оборудование, периферия и умный свет.",
  autoplay: true,
  intervalMs: 4500,
  transitionMs: 600,
  pauseOnHover: true,
  direction: "forward",
  items: GAMING_BRANDS.map((brand, index) => ({ ...brand, image: "", hidden: false, order: index + 1 })),
};

export function isSafeBrandLink(value: string): boolean {
  value = value.trim();
  if (!value) return true;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch { return false; }
}

export function normalizeBrandCarousel(value: unknown): BrandCarouselSettings {
  const input = value && typeof value === "object" ? value as Partial<BrandCarouselSettings> : {};
  const intervalMs = typeof input.intervalMs === "number" && Number.isFinite(input.intervalMs)
    ? Math.max(1000, Math.min(30000, input.intervalMs)) : SEED_BRAND_CAROUSEL.intervalMs;
  const transitionMs = typeof input.transitionMs === "number" && Number.isFinite(input.transitionMs)
    ? Math.max(0, Math.min(2000, intervalMs - 200, input.transitionMs)) : Math.min(SEED_BRAND_CAROUSEL.transitionMs, intervalMs - 200);
  const seen = new Set<string>();
  const items = (Array.isArray(input.items) ? input.items : SEED_BRAND_CAROUSEL.items)
    .filter((brand) => {
      if (!brand || typeof brand.id !== "string" || typeof brand.name !== "string" || seen.has(brand.id)) return false;
      seen.add(brand.id);
      return true;
    })
    .map((brand, index) => ({
      id: brand.id,
      name: brand.name,
      wordmark: typeof brand.wordmark === "string" ? brand.wordmark : brand.name,
      subtitle: typeof brand.subtitle === "string" ? brand.subtitle : "",
      url: typeof brand.url === "string" && isSafeBrandLink(brand.url) ? brand.url.trim() : "",
      lettering: typeof brand.lettering === "string" ? brand.lettering : BRAND_LETTERING_STYLES[0].value,
      image: typeof brand.image === "string" ? brand.image : "",
      hidden: brand.hidden === true,
      order: typeof brand.order === "number" && Number.isFinite(brand.order) ? brand.order : index + 1,
    }))
    .sort((a, b) => a.order - b.order)
    .map((brand, index) => ({ ...brand, order: index + 1 }));
  return {
    title: typeof input.title === "string" ? input.title : SEED_BRAND_CAROUSEL.title,
    description: typeof input.description === "string" ? input.description : SEED_BRAND_CAROUSEL.description,
    autoplay: typeof input.autoplay === "boolean" ? input.autoplay : SEED_BRAND_CAROUSEL.autoplay,
    intervalMs,
    transitionMs,
    pauseOnHover: typeof input.pauseOnHover === "boolean" ? input.pauseOnHover : true,
    direction: input.direction === "backward" ? "backward" : "forward",
    items,
  };
}