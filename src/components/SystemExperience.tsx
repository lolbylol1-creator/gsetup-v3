import { useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import {
  Armchair,
  ArrowRight,
  Award,
  Briefcase,
  Check,
  CheckCircle2,
  Film,
  Gamepad2,
  Lightbulb,
  Mic,
  Moon,
  Music2,
  Power,
  RotateCcw,
  Sun,
  Wrench,
  Zap,
} from "lucide-react";
import { useDB } from "../store";
import {
  isZoneActive,
  lightingFromScene,
  type RoomLighting,
  type SceneId,
  type SystemBlockSettings,
  type SystemSceneConfig,
  type SystemZoneId,
} from "../data/systemExperience";
import SystemRoomVisual from "./SystemRoomVisual";
import { assetUrl } from "../utils/assets";
import "./systemExperience.css";

const SCENE_ICONS: Record<SceneId, typeof Gamepad2> = {
  gaming: Gamepad2,
  cinema: Film,
  work: Briefcase,
  relax: Armchair,
  party: Music2,
  night: Moon,
};

const FEATURE_ICONS = {
  settings: Lightbulb,
  sync: Zap,
  design: Award,
  tools: Wrench,
};

export default function SystemExperience({ previewSettings }: { previewSettings?: SystemBlockSettings }) {
  const db = useDB();
  const settings = previewSettings || db.systemBlock;
  const zones = (settings.zones || []).filter((z) => !z.hidden);

  const initialScene = settings.scenes[0] || {
    id: "gaming",
    name: "Игры",
    colors: {},
    brightness: {},
  };

  const [lighting, setLighting] = useState<RoomLighting>(() =>
    lightingFromScene(initialScene as SystemSceneConfig, zones)
  );
  const [activeSceneId, setActiveSceneId] = useState<SceneId | "custom">("gaming");
  const [selectedZoneId, setSelectedZoneId] = useState<SystemZoneId>("gaming");
  const [phoneBrightness, setPhoneBrightness] = useState<number>(85);
  const [phoneColor, setPhoneColor] = useState<string>("#91EF4D");

  const selectedZone = zones.find((z) => z.id === selectedZoneId) || zones[0];
  const activeCount = zones.filter((z) => isZoneActive(lighting[z.id])).length;

  const applyScene = (sceneId: SceneId) => {
    const scene = settings.scenes.find((s) => s.id === sceneId);
    if (!scene) return;
    setLighting(lightingFromScene(scene, zones));
    setActiveSceneId(sceneId);
    if (scene.colors[selectedZoneId]) {
      setPhoneColor(scene.colors[selectedZoneId]);
    }
  };

  const toggleZone = (id: SystemZoneId) => {
    const cur = lighting[id];
    const zone = zones.find((z) => z.id === id);
    const currentlyOn = isZoneActive(cur);
    const nextOn = !currentlyOn;

    setLighting((prev) => ({
      ...prev,
      [id]: {
        enabled: nextOn,
        color: cur?.color || zone?.defaultColor || "#91EF4D",
        brightness: nextOn ? (cur?.brightness && cur.brightness > 0 ? cur.brightness : 80) : 0,
      },
    }));
    setSelectedZoneId(id);
    setActiveSceneId("custom");
  };

  const toggleAll = () => {
    const allOn = activeCount === zones.length;
    const nextState = !allOn;

    setLighting((prev) => {
      const updated: Partial<RoomLighting> = {};
      for (const z of zones) {
        const cur = prev[z.id];
        updated[z.id] = {
          enabled: nextState,
          color: cur?.color || z.defaultColor,
          brightness: nextState ? (cur?.brightness && cur.brightness > 0 ? cur.brightness : 80) : 0,
        };
      }
      return updated as RoomLighting;
    });
    setActiveSceneId("custom");
  };

  const setZoneColor = (color: string) => {
    setPhoneColor(color);
    setLighting((prev) => ({
      ...prev,
      [selectedZoneId]: {
        ...prev[selectedZoneId],
        enabled: true,
        color,
        brightness: prev[selectedZoneId]?.brightness || 80,
      },
    }));
    setActiveSceneId("custom");
  };

  const setZoneBrightness = (val: number) => {
    setPhoneBrightness(val);
    setLighting((prev) => ({
      ...prev,
      [selectedZoneId]: {
        ...prev[selectedZoneId],
        enabled: val > 0,
        brightness: val,
      },
    }));
    setActiveSceneId("custom");
  };

  const requestSetup = (extraNote = "") => {
    const currentScene = settings.scenes.find((s) => s.id === activeSceneId)?.name || "Индивидуальный";
    const activeZonesSummary = zones
      .filter((z) => isZoneActive(lighting[z.id]))
      .map((z) => `• ${z.name}: ${z.equipmentName} (${z.length || "под размер"})`)
      .join("\n");

    const comment = [
      `=== ЗАПРОС НА ПРОЕКТИРОВАНИЕ И МОНТАЖ СЕТАПА ===`,
      `Концепция: ${settings.title}`,
      `Световой сценарий: ${currentScene}`,
      ``,
      `Выбранные световые зоны (${activeCount} из ${zones.length}):`,
      activeZonesSummary || "• (Все зоны выключены, требуется консультация)",
      ``,
      extraNote ? `Пожелания: ${extraNote}` : "",
    ].join("\n");

    window.dispatchEvent(new CustomEvent("gsetup:request", { detail: { comment } }));
  };

  return (
    <section
      id="system"
      className="system-poster-container scroll-mt-20 border-y border-line bg-[#05090b] py-10 md:py-16"
    >
      <div className="mx-auto max-w-[1360px] px-4 md:px-6">
        {/* ===================== POSTER HEADER ===================== */}
        <div className="system-poster-header border-b border-line/60 pb-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-neon shadow-[0_0_8px_#91EF4D]" />
                <span className="font-display text-xs font-black uppercase tracking-[0.25em] text-neon">
                  {settings.badge}
                </span>
              </div>
              <h2 className="font-display mt-2 text-3xl font-black uppercase tracking-tight text-white sm:text-4xl md:text-5xl">
                {settings.title}
              </h2>
              <div className="mt-1 font-display text-sm font-bold uppercase tracking-wider text-zinc-400">
                {settings.subtitle}
              </div>
            </div>

            {/* Master control */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={toggleAll}
                className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold uppercase transition ${
                  activeCount > 0
                    ? "border-neon bg-neon/15 text-neon shadow-[0_0_20px_rgba(145,239,77,0.2)]"
                    : "border-line bg-black/40 text-zinc-400 hover:border-white/20"
                }`}
                aria-pressed={activeCount > 0}
              >
                <Power size={15} />
                <span className="hidden sm:inline">{activeCount > 0 ? "Вся подсветка вкл." : "Вся подсветка выкл."}</span>
                <span className="sm:hidden">{activeCount > 0 ? "Свет включён" : "Включить свет"}</span>
              </button>
              <button
                type="button"
                onClick={() => applyScene("gaming")}
                className="rounded-xl border border-white/10 px-3 py-2.5 text-xs text-zinc-400 hover:border-neon hover:text-neon"
                title="Сбросить к исходным цветам"
              >
                <RotateCcw size={15} />
              </button>
            </div>
          </div>

          <p className="system-poster-description mt-4 max-w-3xl text-sm leading-relaxed text-zinc-300">
            {settings.description}
          </p>

          {/* 4 Feature Pills */}
          <div className="system-feature-pills mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(settings.features || []).map((feat, idx) => {
              const IconComp = FEATURE_ICONS[feat.icon] || Lightbulb;
              return (
                <div
                  key={feat.id || idx}
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-neon/40 bg-neon/10 text-neon">
                    <IconComp size={16} />
                  </span>
                  <span className="font-display text-xs font-bold uppercase tracking-wide text-zinc-200">
                    {feat.title}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* ===================== SYSTEM HERO VISUAL ===================== */}
        <div className="system-system-hero mt-7 overflow-hidden rounded-2xl border border-white/10">
          <div className="system-system-hero-copy">
            <div className="system-system-hero-kicker">GSETUP SYSTEM / ЕДИНАЯ СИСТЕМА</div>
            <h3>Свет, техника и управление — в одном сценарии</h3>
            <p>
              Проектируем игровое пространство как единую систему: подсветка, TV-зона, игровое место,
              умное управление и настройка работают согласованно, а не как набор отдельных устройств.
            </p>
            <div className="system-system-hero-tags" aria-label="Ключевые элементы системы">
              <span>СВЕТ</span>
              <span>ТЕХНИКА</span>
              <span>УПРАВЛЕНИЕ</span>
              <span>МОНТАЖ</span>
            </div>
          </div>
          <div className="system-system-hero-media">
            <img
              src={assetUrl(settings.roomImage || "/images/system-iso.jpg")}
              alt="Игровое пространство GSETUP с единой системой подсветки и управления"
              loading="lazy"
            />
            <div className="system-system-hero-overlay" />
            <div className="system-system-hero-status">
              <span className="system-system-hero-status-dot" />
              <span>СИСТЕМА АКТИВНА</span>
            </div>
            <div className="system-system-hero-stats">
              <div><strong>{zones.length}</strong><span>зон</span></div>
              <div><strong>{settings.scenes.length}</strong><span>сценариев</span></div>
              <div><strong>1</strong><span>система</span></div>
            </div>
          </div>
        </div>

        {/* ===================== CENTER ROOM VISUAL ===================== */}
        <div className="mt-7">
          <SystemRoomVisual
            zones={zones}
            lighting={lighting}
            selectedZoneId={selectedZoneId}
            onZoneClick={toggleZone}
            onReset={() => applyScene("gaming")}
          />
        </div>

        {/* Mobile-first controls: small scene chips, clear zone switches and one selected-zone card. */}
        <div className="system-mobile-controller mt-4 lg:hidden">
          <div className="system-mobile-scene-section">
            <div className="mb-2 flex items-center justify-between gap-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-500">Сценарий</p>
              <span className="text-[10px] text-zinc-600">{settings.scenes.find((scene) => scene.id === activeSceneId)?.name || "Свой"}</span>
            </div>
            <div className="system-mobile-scene-rail scrollbar-thin flex snap-x snap-mandatory gap-2 overflow-x-auto pb-2">
              {settings.scenes.map((scene) => {
                const Icon = SCENE_ICONS[scene.id] || Gamepad2;
                const active = activeSceneId === scene.id;
                return <button key={scene.id} type="button" aria-pressed={active} onClick={() => applyScene(scene.id)} className={`system-mobile-scene-chip ${active ? "is-active" : ""}`}>
                  <Icon size={14} /> {scene.name}
                </button>;
              })}
            </div>
          </div>

          <div className="system-mobile-zone-section mt-4">
            <div className="mb-2 flex items-center justify-between gap-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-500">Световые зоны</p>
              <span className="text-[10px] text-neon">{activeCount} / {zones.length} включено</span>
            </div>
            <div className="system-mobile-zone-grid">
              {zones.map((zone) => {
                const active = isZoneActive(lighting[zone.id]);
                const selected = selectedZoneId === zone.id;
                const color = lighting[zone.id]?.color || zone.defaultColor;
                return <button key={zone.id} type="button" aria-pressed={active} aria-label={`${zone.name}: ${active ? "выключить" : "включить"} подсветку`} onClick={() => toggleZone(zone.id)} className={`system-mobile-zone-toggle ${selected ? "is-selected" : ""} ${active ? "is-on" : ""}`} style={{ "--zone-color": color } as CSSProperties}>
                  <span className="system-mobile-zone-number" style={{ background: active ? color : undefined }}>{zone.number}</span>
                  <span className="min-w-0 flex-1 text-left"><span className="block truncate text-xs font-semibold">{zone.short || zone.name}</span><span className={`mt-0.5 block text-[9px] ${active ? "text-neon" : "text-zinc-600"}`}>{active ? "Свет включён" : "Выключено"}</span></span>
                  <span className="system-mobile-zone-dot" />
                </button>;
              })}
            </div>
          </div>

          {selectedZone && (
            <div className="system-mobile-zone-detail mt-4" style={{ "--zone-color": lighting[selectedZone.id]?.color || selectedZone.defaultColor } as React.CSSProperties}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0"><p className="text-[9px] font-bold uppercase tracking-[0.14em] text-zinc-500">Зона {selectedZone.number}</p><h3 className="font-display mt-1 text-sm font-extrabold uppercase text-white">{selectedZone.name}</h3></div>
                <span className="shrink-0 text-[10px] font-semibold text-neon">{lighting[selectedZone.id]?.brightness || 0}%</span>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-zinc-400">{selectedZone.equipmentDesc}</p>
              <p className="mt-2 text-[10px] font-medium text-zinc-300">{selectedZone.equipmentName}{selectedZone.length ? ` · ${selectedZone.length}` : ""}</p>
              <div className="mt-3 flex items-center gap-3">
                <Sun size={14} className="shrink-0 text-zinc-500" />
                <input type="range" min="0" max="100" value={lighting[selectedZone.id]?.brightness || 0} onChange={(event) => {
                  const brightness = Number(event.target.value);
                  setLighting((current) => ({ ...current, [selectedZone.id]: { ...current[selectedZone.id], brightness, enabled: brightness > 0 } }));
                  setActiveSceneId("custom");
                }} aria-label={`Яркость зоны ${selectedZone.name}`} className="w-full accent-[#91EF4D]" />
                <button type="button" role="switch" aria-checked={isZoneActive(lighting[selectedZone.id])} aria-label={`${isZoneActive(lighting[selectedZone.id]) ? "Выключить" : "Включить"} ${selectedZone.name}`} onClick={() => toggleZone(selectedZone.id)} className={`system-mobile-power ${isZoneActive(lighting[selectedZone.id]) ? "is-on" : ""}`}><Power size={14} /></button>
              </div>
              <div className="mt-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2" aria-label="Выбрать цвет зоны">
                  {["#91EF4D", "#50D6FF", "#A668FF", "#FF4593", "#FFAA5A"].map((color) => <button key={color} type="button" aria-label={`Цвет ${color}`} aria-pressed={lighting[selectedZone.id]?.color === color} onClick={() => {
                    setLighting((current) => ({ ...current, [selectedZone.id]: { ...current[selectedZone.id], color, enabled: true, brightness: current[selectedZone.id]?.brightness || 70 } }));
                    setActiveSceneId("custom");
                  }} className={`system-mobile-color ${lighting[selectedZone.id]?.color === color ? "is-selected" : ""}`} style={{ background: color }} />)}
                </div>
                <Link to={`/catalog?cat=${selectedZone.category}`} className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-neon">Оборудование <ArrowRight size={13} /></Link>
              </div>
            </div>
          )}

          <details className="system-mobile-details mt-3">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3 py-3 text-xs text-zinc-400">Управление и подключение устройств <Mic size={14} className="text-neon" /></summary>
            <div className="px-3 pb-3 text-[10px] leading-relaxed text-zinc-500"><p>{settings.aliceDevice}: {settings.aliceFeatures.slice(0, 3).join(" · ")}.</p><p className="mt-2">Настоящее управление требует совместимых устройств, хаба и настройки. Интерактивная схема демонстрирует концепцию.</p></div>
          </details>
          <button type="button" onClick={() => requestSetup()} className="btn-neon mt-3 flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 text-[11px]">Обсудить мою систему <ArrowRight size={15} /></button>
        </div>

        {/* ===================== 4-PANEL INFOGRAPHIC GRID ===================== */}
        <div className="system-poster-infographics mt-8 grid gap-5 lg:grid-cols-4">
          {/* PANEL 1: Top-down Floor Plan */}
          <div className="card flex flex-col justify-between overflow-hidden p-5">
            <div>
              <div className="text-[10px] font-black uppercase tracking-[0.2em] text-neon">
                ПЛАН РАЗМЕЩЕНИЯ ПОДСВЕТКИ
              </div>
              <div className="font-display text-xs font-extrabold uppercase text-zinc-400">Вид сверху</div>

              {/* Architectural Top-Down Mini Map */}
              <div className="relative mt-4 aspect-square w-full overflow-hidden rounded-xl border border-white/10 bg-[#04080a] p-2">
                <svg viewBox="0 0 300 300" className="h-full w-full select-none">
                  <defs>
                    <filter id="planGlow" x="-30%" y="-30%" width="160%" height="160%">
                      <feGaussianBlur stdDeviation="3" />
                    </filter>
                  </defs>

                  {/* Room outer perimeter & walls */}
                  <rect x="25" y="25" width="250" height="250" fill="#060f13" stroke="#25353d" strokeWidth="3" rx="4" />
                  {/* Doorway opening */}
                  <path d="M25 210 L25 255" stroke="#060f13" strokeWidth="5" />
                  <path d="M25 210 A45 45 0 0 1 70 255" fill="none" stroke="#3b525f" strokeWidth="1" strokeDasharray="3 3" />

                  {/* Gaming desk & monitors (Zone 1) */}
                  <rect x="70" y="115" width="90" height="42" fill="#0b171c" stroke="#31434c" strokeWidth="1.5" rx="3" />
                  <path d="M80 120 L150 120" stroke="#48606d" strokeWidth="2.5" />
                  <circle cx="115" cy="148" r="12" fill="#132228" stroke="#31434c" strokeWidth="1" />

                  {/* Shelves & cabinets behind desk (Zone 2) */}
                  <rect x="35" y="45" width="70" height="60" fill="#091418" stroke="#2c3c45" strokeWidth="1" />
                  <line x1="35" y1="65" x2="105" y2="65" stroke="#25353d" strokeWidth="1" />
                  <line x1="35" y1="85" x2="105" y2="85" stroke="#25353d" strokeWidth="1" />

                  {/* TV media console & screen (Zone 4 & 5) */}
                  <rect x="235" y="95" width="30" height="90" fill="#0b171c" stroke="#31434c" strokeWidth="1.5" rx="3" />
                  <line x1="240" y1="105" x2="240" y2="175" stroke="#4a6370" strokeWidth="3" />

                  {/* Sofa lounge (Zone 7) */}
                  <rect x="95" y="185" width="110" height="55" fill="#0e1a20" stroke="#31434c" strokeWidth="1.5" rx="6" />
                  <rect x="100" y="218" width="100" height="18" fill="#14242c" rx="3" />

                  {/* Glowing LED contours per active zone */}
                  {zones.map((zone) => {
                    const active = isZoneActive(lighting[zone.id]);
                    const color = lighting[zone.id]?.color || zone.defaultColor;
                    if (!active || !zone.planPath) return null;

                    return (
                      <path
                        key={`plan-light-${zone.id}`}
                        d={zone.planPath}
                        fill="none"
                        stroke={color}
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        filter="url(#planGlow)"
                        style={{ mixBlendMode: "screen" }}
                      />
                    );
                  })}

                  {/* Interactive zone pins on map */}
                  {zones.map((zone) => {
                    const active = isZoneActive(lighting[zone.id]);
                    const color = lighting[zone.id]?.color || zone.defaultColor;
                    const isSelected = selectedZoneId === zone.id;
                    const [px, py] = zone.planPos;

                    return (
                      <g
                        key={`pin-${zone.id}`}
                        onClick={() => toggleZone(zone.id)}
                        className="cursor-pointer transition-transform hover:scale-125"
                      >
                        <circle
                          cx={px}
                          cy={py}
                          r={isSelected ? 10 : 8}
                          fill={active ? color : "#1a252b"}
                          stroke="#ffffff"
                          strokeWidth={isSelected ? 2 : 1}
                          filter={active ? "url(#planGlow)" : undefined}
                        />
                        <text
                          x={px}
                          y={py + 3.5}
                          textAnchor="middle"
                          fill={active ? "#041108" : "#8ea1ab"}
                          fontSize="9"
                          fontWeight="bold"
                          fontFamily="sans-serif"
                        >
                          {zone.number}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            <div className="mt-4 border-t border-line/60 pt-3 text-[11px] text-zinc-400">
              Нажмите на номер зоны на плане, чтобы включить/выключить соответствующую подсветку.
            </div>
          </div>

          {/* PANEL 2: Equipment List for Zones */}
          <div className="card flex flex-col justify-between overflow-hidden p-5">
            <div>
              <div className="text-[10px] font-black uppercase tracking-[0.2em] text-neon">
                ИСПОЛЬЗУЕМОЕ ОБОРУДОВАНИЕ
              </div>
              <div className="font-display text-xs font-extrabold uppercase text-zinc-400">
                По зонам помещения
              </div>

              <div className="scrollbar-thin mt-4 max-h-[310px] space-y-2.5 overflow-y-auto pr-1">
                {zones.map((zone) => {
                  const active = isZoneActive(lighting[zone.id]);
                  const color = lighting[zone.id]?.color || zone.defaultColor;
                  const isSelected = selectedZoneId === zone.id;

                  return (
                    <div
                      key={zone.id}
                      onClick={() => {
                        setSelectedZoneId(zone.id);
                        if (!active) toggleZone(zone.id);
                      }}
                      className={`cursor-pointer rounded-xl border p-2.5 transition-all ${
                        isSelected
                          ? "border-neon bg-neon/10"
                          : active
                          ? "border-white/20 bg-white/5"
                          : "border-line bg-black/30 opacity-60 hover:opacity-100"
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <span
                          className="grid h-6 w-6 shrink-0 place-items-center rounded-full font-display text-xs font-black text-black"
                          style={{ backgroundColor: color }}
                        >
                          {zone.number}
                        </span>
                        <div className="min-w-0 flex-1 leading-tight">
                          <div className="flex items-baseline justify-between gap-1">
                            <span className="truncate font-display text-xs font-bold text-white">
                              {zone.equipmentName}
                            </span>
                          </div>
                          <p className="mt-1 line-clamp-2 text-[10px] leading-tight text-zinc-400">
                            {zone.equipmentDesc}
                          </p>
                          {zone.length && (
                            <span className="mt-1 inline-block text-[9px] font-semibold text-neon">
                              {zone.length}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 border-t border-line/60 pt-3">
              <Link
                to="/catalog"
                className="btn-outline flex items-center justify-center gap-2 rounded-lg py-2 text-[11px]"
              >
                Все товары каталога <ArrowRight size={13} />
              </Link>
            </div>
          </div>

          {/* PANEL 3: Control via Alice (Yandex Station) */}
          <div className="card flex flex-col justify-between overflow-hidden p-5">
            <div>
              <div className="text-[10px] font-black uppercase tracking-[0.2em] text-neon">
                {settings.aliceTitle}
              </div>
              <div className="font-display text-xs font-extrabold uppercase text-zinc-400">
                {settings.aliceDevice}
              </div>

              {/* Station Graphic */}
              <div className="relative mt-4 flex items-center justify-center rounded-xl border border-white/10 bg-[#0b1016] p-3">
                <div className="relative grid h-16 w-32 place-items-center rounded-full border border-violet-500/40 bg-[#160d29] shadow-[0_0_30px_rgba(168,85,247,0.3)]">
                  <span className="h-4 w-4 rounded-full bg-violet-400 shadow-[0_0_12px_#c084fc]" />
                  <span className="absolute inset-x-3 bottom-2 h-1 rounded-full bg-neon/80 shadow-[0_0_8px_#91EF4D]" />
                </div>
              </div>

              {/* Alice Capabilities */}
              <ul className="mt-4 space-y-1 text-[11px] text-zinc-300">
                {(settings.aliceFeatures || []).map((feat, idx) => (
                  <li key={idx} className="flex items-center gap-2">
                    <Check size={12} className="shrink-0 text-neon" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Clickable Voice Commands */}
            <div className="mt-4 border-t border-line/60 pt-3">
              <div className="text-[9px] font-bold uppercase tracking-wider text-zinc-500">
                ПРИМЕРЫ ГОЛОСОВЫХ КОМАНД (нажмите для проверки):
              </div>
              <div className="mt-2 space-y-1.5">
                {(settings.aliceCommands || []).map((cmd, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => applyScene(cmd.sceneId)}
                    className="flex w-full items-center justify-between rounded-lg border border-line bg-black/40 px-2.5 py-1.5 text-left text-[10px] text-zinc-300 transition hover:border-violet-400 hover:text-white"
                  >
                    <span className="truncate">{cmd.command}</span>
                    <Mic size={11} className="shrink-0 text-violet-400" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* PANEL 4: Control in Govee App */}
          <div className="card flex flex-col justify-between overflow-hidden p-5">
            <div>
              <div className="text-[10px] font-black uppercase tracking-[0.2em] text-neon">
                {settings.appTitle}
              </div>
              <div className="font-display text-xs font-extrabold uppercase text-zinc-400">
                {settings.appSubtitle}
              </div>

              {/* Interactive Phone UI Frame */}
              <div className="relative mt-4 flex flex-col items-center rounded-2xl border border-white/10 bg-[#081216] p-3 text-center">
                <span className="text-[9px] font-semibold tracking-wider text-zinc-400">
                  {selectedZone.name}
                </span>

                {/* Color wheel preview buttons */}
                <div className="mt-2 flex items-center justify-center gap-1.5">
                  {["#91EF4D", "#50D6FF", "#A668FF", "#FF4593", "#FFAA5A", "#FFFFFF"].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setZoneColor(c)}
                      className={`h-5 w-5 rounded-full border transition-transform ${
                        phoneColor.toLowerCase() === c.toLowerCase() ? "scale-125 border-white" : "border-white/20"
                      }`}
                      style={{ backgroundColor: c }}
                      title={`Выбрать цвет ${c}`}
                    />
                  ))}
                </div>

                {/* Brightness slider */}
                <div className="mt-3 w-full px-2">
                  <div className="flex justify-between text-[9px] text-zinc-400">
                    <span>Яркость</span>
                    <span>{phoneBrightness}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={phoneBrightness}
                    onChange={(e) => setZoneBrightness(Number(e.target.value))}
                    className="mt-1 w-full accent-[#91EF4D]"
                  />
                </div>
              </div>

              {/* App Checklist */}
              <ul className="mt-4 space-y-1.5 text-[11px] text-zinc-300">
                {(settings.appFeatures || []).map((feat, idx) => (
                  <li key={idx} className="flex items-center gap-2">
                    <CheckCircle2 size={13} className="shrink-0 text-neon" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-4 border-t border-line/60 pt-3">
              <button
                type="button"
                onClick={() => requestSetup()}
                className="btn-neon w-full rounded-lg py-2.5 text-center text-[10px] font-bold uppercase"
              >
                Запросить подбор системы
              </button>
            </div>
          </div>
        </div>

        {/* ===================== BOTTOM: SCENARIOS & WHY ===================== */}
        <div className="system-poster-bottom mt-6 grid gap-5 lg:grid-cols-[1.8fr_1fr]">
          {/* SCENARIOS */}
          <div className="card p-5">
            <div className="flex items-baseline justify-between border-b border-line pb-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-neon">
                  ВАРИАНТЫ СЦЕНАРИЕВ ОСВЕЩЕНИЯ
                </span>
                <div className="font-display text-xs font-extrabold uppercase text-zinc-400">
                  Переключайте в один клик
                </div>
              </div>
              <span className="text-[10px] text-zinc-500">6 готовых режимов</span>
            </div>

            <div className="system-scenario-rail mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {(settings.scenes || []).map((sc) => {
                const IconComp = SCENE_ICONS[sc.id] || Gamepad2;
                const isActive = activeSceneId === sc.id;
                const primaryColor = sc.colors.gaming || "#91EF4D";

                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => applyScene(sc.id)}
                    className={`system-scenario-card flex flex-col justify-between rounded-xl border p-3 text-left transition-all ${
                      isActive
                        ? "border-neon bg-neon/10 shadow-[0_0_24px_rgba(145,239,77,0.2)] scale-[1.02]"
                        : "border-line bg-black/40 hover:border-white/20 hover:bg-white/5"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span
                          className="grid h-8 w-8 place-items-center rounded-lg border text-white transition-colors"
                          style={{
                            borderColor: isActive ? primaryColor : "#31434c",
                            backgroundColor: isActive ? `${primaryColor}25` : "#0b151a",
                            color: isActive ? primaryColor : "#e4eaed",
                          }}
                        >
                          <IconComp size={16} />
                        </span>
                        {isActive && (
                          <span className="h-2 w-2 rounded-full bg-neon shadow-[0_0_8px_#91EF4D]" />
                        )}
                      </div>
                      <div className="font-display mt-2.5 text-xs font-black uppercase text-white">
                        {sc.name}
                      </div>
                      <p className="mt-1 line-clamp-2 text-[10px] leading-snug text-zinc-400">
                        {sc.hint}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center gap-1">
                      {["gaming", "cabinets", "ceiling", "television"].map((zId) => {
                        const col = sc.colors[zId as SystemZoneId] || "#91EF4D";
                        return (
                          <span
                            key={zId}
                            className="h-1.5 flex-1 rounded-full"
                            style={{ backgroundColor: col }}
                          />
                        );
                      })}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* WHY GAMING SETUP */}
          <div className="card flex flex-col justify-between p-5 border-neon/30 bg-gradient-to-br from-[#0c1c14] via-[#07120e] to-[#0a1811]">
            <div>
              <div className="text-[10px] font-black uppercase tracking-[0.2em] text-neon">
                {settings.whyTitle}
              </div>
              <div className="font-display text-sm font-extrabold uppercase text-white">
                Проектируем · Поставляем · Монтируем
              </div>

              <ul className="mt-4 space-y-2.5 text-xs text-zinc-200">
                {(settings.whyPoints || []).map((pt, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-neon/20 text-neon">
                      <Check size={12} strokeWidth={3} />
                    </span>
                    <span className="leading-tight">{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 pt-4 border-t border-line/60">
              <button
                type="button"
                onClick={() => requestSetup()}
                className="btn-neon flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-xs"
              >
                Заказать такой setup <ArrowRight size={15} />
              </button>
              <div className="mt-2 text-center text-[10px] text-zinc-500">
                Выезд на замер по СПб и ЛО — бесплатно
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
