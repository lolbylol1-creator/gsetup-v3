import type { CSSProperties } from "react";
import { assetUrl } from "../utils/assets";

/*
 * Знак голосового помощника Алисы (Яндекс): градиентная сфера
 * красно-оранжевых тонов с белой «улыбкой» — так логотип выглядит
 * на устройствах Яндекс Станция. Используется в блоке
 * «Управление через Алису».
 */

interface AliceLogoProps {
  size?: number;
  className?: string;
  style?: CSSProperties;
  glow?: boolean;
}

export default function AliceLogo({ size = 44, className = "", style, glow = true }: AliceLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      style={style}
      role="img"
      aria-label="Логотип Алисы (Яндекс)"
    >
      <defs>
        <linearGradient id="alice-grad" x1="14" y1="8" x2="50" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF3352" />
          <stop offset="48%" stopColor="#FF4E2A" />
          <stop offset="100%" stopColor="#FF9E00" />
        </linearGradient>
        <radialGradient id="alice-sheen" cx="0.3" cy="0.22" r="0.9">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
          <stop offset="42%" stopColor="#ffffff" stopOpacity="0.05" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Градиентная сфера */}
      <circle cx="32" cy="32" r="29" fill="url(#alice-grad)" />
      <circle cx="32" cy="32" r="29" fill="url(#alice-sheen)" />
      {/* Белая «улыбка» */}
      <path
        d="M17 36.5 C22.5 46.5, 41.5 46.5, 47 36.5 C45 47.5, 36 51.5, 32 51.5 C28 51.5, 19 47.5, 17 36.5 Z"
        fill="#ffffff"
        fillOpacity="0.95"
      />
      {glow && (
        <>
          <circle cx="32" cy="32" r="30.5" stroke="#FF5A2A" strokeOpacity="0.45" strokeWidth="1" fill="none" />
          <circle cx="32" cy="32" r="33" stroke="#FF5A2A" strokeOpacity="0.16" strokeWidth="2" fill="none" />
        </>
      )}
    </svg>
  );
}

/*
 * Иллюстрация Яндекс Станции: реалистичный продуктовый снимок колонки
 * (сгенерирован заранее и лежит в /images/alice-station.jpg, ~10 КБ)
 * рядом с логотипом Алисы.
 */
export function YandexStationGraphic({ aliceSize = 40 }: { aliceSize?: number }) {
  return (
    <div className="relative flex items-center justify-center gap-4 rounded-xl border border-white/10 bg-gradient-to-b from-[#12101d] to-[#0a0912] p-4">
      {/* Реалистичный снимок Станции */}
      <div className="relative shrink-0">
        <img
          src={assetUrl("/images/alice-station.jpg")}
          alt="Яндекс Станция с Алисой"
          loading="lazy"
          width={106}
          height={164}
          className="h-[88px] w-auto rounded-lg border border-white/10 shadow-[0_10px_24px_rgba(0,0,0,0.55)]"
        />
        <span className="pointer-events-none absolute inset-0 rounded-lg bg-gradient-to-t from-[#91EF4D]/10 via-transparent to-white/5" />
      </div>
      {/* Логотип Алисы + подпись */}
      <div className="flex flex-col items-center gap-1.5">
        <AliceLogo size={aliceSize} />
        <span className="font-display text-[9px] font-black uppercase tracking-[0.18em] text-zinc-300">Алиса</span>
      </div>
    </div>
  );
}
