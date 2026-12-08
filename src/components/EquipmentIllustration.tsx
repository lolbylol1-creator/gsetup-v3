import { useId } from "react";

export default function EquipmentIllustration({ type, brand }: { type: string; brand: string }) {
  const gradientId = useId();
  const color = `url(#${gradientId})`;
  const isCob = type === "COB Strip";
  const isStrip = ["LED Strip", "COB Strip", "Удлинитель ленты", "Neon Rope"].includes(type);

  let drawing;
  if (isStrip) {
    drawing = (
      <>
        <ellipse cx="136" cy="105" rx="61" ry="46" stroke="#485256" strokeWidth="10" />
        <ellipse cx="136" cy="105" rx="44" ry="32" stroke="#263236" strokeWidth="8" />
        <path d="M194 108 C210 143 224 150 260 143" stroke="#aab7b6" strokeWidth="10" strokeLinecap="round" />
        {isCob || type === "Neon Rope" ? (
          <path d="M81 91 C90 62 124 55 154 65 C178 72 194 91 194 108 C210 143 224 150 260 143" stroke={color} strokeWidth="7" strokeLinecap="round" />
        ) : (
          <path d="M81 91 C90 62 124 55 154 65 C178 72 194 91 194 108 C210 143 224 150 260 143" stroke={color} strokeWidth="7" strokeDasharray="3 9" strokeLinecap="round" />
        )}
        <circle cx="136" cy="105" r="15" stroke="#647477" strokeWidth="4" />
      </>
    );
  } else if (type === "Светодиодный профиль") {
    drawing = (
      <>
        <path d="m68 119 142-55 43 24-141 58Z" fill="#334248" stroke="#a0adb1" strokeWidth="2" />
        <path d="m68 119 44 27v24l-44-27Z" fill="#62737a" stroke="#b4c1c6" strokeWidth="2" />
        <path d="m112 146 141-58v24l-141 58Z" fill="#18252b" stroke="#82999f" strokeWidth="2" />
        <path d="m85 118 127-49 19 11-126 50Z" fill="#d8e5e3" opacity="0.8" />
        <path d="m91 126 135-52" stroke={color} strokeWidth="3" />
      </>
    );
  } else if (type === "Торшер") {
    drawing = (
      <>
        <ellipse cx="160" cy="166" rx="36" ry="10" fill="#263337" stroke="#667778" strokeWidth="2" />
        <rect x="154" y="27" width="12" height="139" rx="5" fill="#43545a" />
        <path d="M160 32v125" stroke={color} strokeWidth="5" strokeLinecap="round" />
        <path d="M130 85c-12 20-12 34 0 52M190 85c12 20 12 34 0 52" stroke={color} strokeWidth="1" opacity="0.25" />
      </>
    );
  } else if (type === "Умная лампочка") {
    drawing = (
      <>
        <path d="M135 124c-3-18-27-25-27-51a52 44 0 0 1 104 0c0 26-24 33-27 51Z" fill="#dbe4e2" stroke="#c2d0ca" strokeWidth="2" />
        <path d="M120 81h80" stroke={color} strokeWidth="5" opacity="0.8" />
        <path d="M135 124h50v27l-11 12h-28l-11-12Z" fill="#64767b" />
        <path d="M135 131h50M135 139h50M135 147h50" stroke="#bac7c9" strokeWidth="3" />
      </>
    );
  } else if (type === "Световая штора" || type === "Panels") {
    drawing = type === "Световая штора" ? (
      <>
        <path d="M72 40h176" stroke="#698076" strokeWidth="3" />
        {[78, 105, 132, 159, 186, 213, 240].map((x) => <path key={x} d={`M${x} 41v124`} stroke={color} strokeWidth="3" strokeDasharray="1 14" strokeLinecap="round" />)}
      </>
    ) : (
      <g stroke={color} strokeWidth="3" fill="#172129">
        {["97,57 116,46 135,57 135,79 116,90 97,79", "138,57 157,46 176,57 176,79 157,90 138,79", "117,93 136,82 155,93 155,115 136,126 117,115", "158,93 177,82 196,93 196,115 177,126 158,115", "178,57 197,46 216,57 216,79 197,90 178,79", "137,129 156,118 175,129 175,151 156,162 137,151"].map((points) => <polygon key={points} points={points} />)}
      </g>
    );
  } else if (type.includes("колонка")) {
    drawing = (
      <>
        <rect x="117" y="48" width="87" height="120" rx="23" fill="#2f3b43" stroke="#697c80" strokeWidth="2" />
        <ellipse cx="160" cy="49" rx="42" ry="13" fill="#17232b" stroke={color} strokeWidth="3" />
        {type.includes("экран") ? <rect x="129" y="74" width="63" height="39" rx="5" fill="#131a24" stroke={color} strokeWidth="2" /> : <path d="M130 94h61M130 102h61M130 110h61M130 118h61M130 126h61M130 134h61M130 142h61" stroke="#52656b" strokeWidth="2" strokeDasharray="1 4" />}
      </>
    );
  } else if (type === "Розетка" || type === "Выключатель" || type.includes("Хаб") || type.includes("HDMI")) {
    drawing = (
      <>
        <rect x="107" y="57" width="105" height="102" rx="16" fill="#d5dddd" stroke="#819391" strokeWidth="2" />
        {type === "Розетка" ? <><circle cx="160" cy="106" r="32" fill="#aebfbd" stroke="#768985" strokeWidth="2" /><circle cx="148" cy="106" r="5" fill="#233339" /><circle cx="173" cy="106" r="5" fill="#233339" /></> : type === "Выключатель" ? <rect x="119" y="68" width="80" height="72" rx="5" fill="#f1f4f0" stroke="#b7c9c2" /> : <circle cx="160" cy="97" r="15" fill="#bcc9c4" />}
        <path d="M148 146h24" stroke="#91EF4D" strokeWidth="3" strokeLinecap="round" />
      </>
    );
  } else if (type.includes("монитор") || type === "TV Backlight") {
    drawing = (
      <>
        <rect x="69" y="47" width="181" height="110" rx="7" fill="#17202b" stroke={color} strokeWidth="4" />
        <rect x="76" y="54" width="167" height="96" rx="3" fill="#12171e" />
        <path d="M144 158v15h32v-15M125 176h71" stroke="#697d82" strokeWidth="4" strokeLinecap="round" />
        <path d="m81 136 38-35 27 21 40-49 53 61" stroke={color} strokeWidth="1.5" opacity="0.4" />
      </>
    );
  } else if (type === "Световые колонки" || type === "Настенный светильник") {
    drawing = <><rect x="107" y="46" width="27" height="116" rx="10" fill="#283639" stroke={color} strokeWidth="3" /><rect x="185" y="46" width="27" height="116" rx="10" fill="#283639" stroke={color} strokeWidth="3" /></>;
  } else if (type === "Световой модуль") {
    drawing = <><path d="m110 78 49-25 49 25v58l-49 26-49-26Z" fill="#283638" stroke="#adc6bf" strokeWidth="2" /><path d="m159 103 49-25M110 78l49 25v59" stroke={color} strokeWidth="3" /></>;
  } else {
    drawing = <><ellipse cx="160" cy="150" rx="45" ry="13" fill="#3c5052" stroke="#91EF4D" strokeWidth="2" /><path d="M115 150V75c0-34 90-34 90 0v75" fill="#aac3c0" stroke="#d1e1d7" strokeWidth="2" /><ellipse cx="160" cy="75" rx="45" ry="13" fill={color} /><path d="M129 99h62M129 112h62" stroke={color} strokeWidth="4" opacity="0.8" /></>;
  }

  return (
    <div className="flex h-full w-full flex-col justify-center p-4">
      <svg viewBox="0 0 320 210" className="min-h-0 w-full flex-1" role="img" aria-label={`Схематичное изображение: ${type}`}>
        <defs><linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#91EF4D" /><stop offset="0.5" stopColor="#75dcff" /><stop offset="1" stopColor="#bd94ff" /></linearGradient></defs>
        {drawing}
      </svg>
      <div className="text-center text-[9px] font-medium uppercase tracking-widest text-zinc-500">{brand} / схема товара</div>
    </div>
  );
}