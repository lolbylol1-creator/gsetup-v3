import { useId, useRef, useState, type PointerEvent } from "react";
import { Box as BoxIcon, LayoutDashboard, Move, RotateCcw } from "lucide-react";
import { isZoneActive, type RoomLighting, type SystemZoneConfig, type SystemZoneId } from "../data/systemExperience";
import Room3D from "./Room3D";

type ViewMode = "3d" | "plan";

interface SystemRoomVisualProps {
  zones: SystemZoneConfig[];
  lighting: RoomLighting;
  selectedZoneId: SystemZoneId;
  onZoneClick: (id: SystemZoneId) => void;
  onReset: () => void;
  calibrationMode?: boolean;
  onBadgePositionChange?: (id: SystemZoneId, pos: [number, number]) => void;
  onTargetPositionChange?: (id: SystemZoneId, pos: [number, number]) => void;
}

// The plan uses one fixed 800 x 560 coordinate system, so markers and LED
// contours always match the room geometry regardless of screen size.
const PLAN_W = 800;
const PLAN_H = 560;
const WALL = { x: 60, y: 60, w: 680, h: 400 };

export default function SystemRoomVisual({
  zones,
  lighting,
  selectedZoneId,
  onZoneClick,
  onReset,
  calibrationMode = false,
  onBadgePositionChange,
  onTargetPositionChange,
}: SystemRoomVisualProps) {
  const uid = useId().replace(/:/g, "");
  const frameRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ zoneId: SystemZoneId; kind: "badge" | "target"; pointerId: number } | null>(null);
  const [hoveredZoneId, setHoveredZoneId] = useState<SystemZoneId | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("3d");
  // Calibration works on the 2D plan only, so the 3D view is disabled there.
  const show3d = viewMode === "3d" && !calibrationMode;
  const litCount = zones.filter((zone) => isZoneActive(lighting[zone.id])).length;

  const startDrag = (event: PointerEvent<Element>, zoneId: SystemZoneId, kind: "badge" | "target") => {
    if (!calibrationMode) return;
    event.preventDefault();
    event.stopPropagation();
    dragRef.current = { zoneId, kind, pointerId: event.pointerId };
    frameRef.current?.setPointerCapture(event.pointerId);
    onZoneClick(zoneId);
  };

  const drag = (event: PointerEvent<HTMLDivElement>) => {
    const active = dragRef.current;
    const frame = frameRef.current;
    if (!calibrationMode || !active || !frame || active.pointerId !== event.pointerId) return;
    const rect = frame.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    // Convert pointer position back into the shared plan coordinate system.
    const pos: [number, number] = [
      Math.round(Math.max(0, Math.min(PLAN_W, ((event.clientX - rect.left) / rect.width) * PLAN_W))),
      Math.round(Math.max(0, Math.min(PLAN_H, ((event.clientY - rect.top) / rect.height) * PLAN_H))),
    ];
    if (active.kind === "badge") onBadgePositionChange?.(active.zoneId, pos);
    else onTargetPositionChange?.(active.zoneId, pos);
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null;
  };

  return (
    <div className={`system-room-shell relative overflow-hidden rounded-2xl border border-line bg-[#04080a] shadow-[0_0_50px_rgba(0,0,0,0.8)] ${calibrationMode ? "is-calibrating" : ""}`}>
      <div className="system-room-bar flex items-center justify-between border-b border-white/5 bg-[#060c0f]/80 px-4 py-2.5 backdrop-blur">
        <div className="flex items-center gap-2 text-[11px] text-zinc-400">
          <span className={`h-2 w-2 rounded-full transition-colors ${litCount ? "bg-neon shadow-[0_0_8px_#91EF4D]" : "bg-zinc-600"}`} />
          <span className="font-semibold text-zinc-200">{calibrationMode ? "Настройка положения маркеров" : show3d ? "3D-модель комнаты" : "План размещения подсветки"}</span>
          <span className="text-zinc-500">· {litCount} из {zones.length}</span>
        </div>
        <div className="flex items-center gap-1.5">
          {calibrationMode && <span className="hidden items-center gap-1 text-[10px] text-neon sm:flex"><Move size={12} /> Перетаскивайте маркеры</span>}
          {!calibrationMode && (
            <div className="system-mode-switch flex items-center rounded-md border border-white/10 bg-black/30 p-0.5" role="group" aria-label="Режим отображения">
              <button type="button" onClick={() => setViewMode("3d")} aria-pressed={show3d} className={`flex items-center gap-1 rounded px-2 py-1 text-[11px] font-semibold transition-colors ${show3d ? "bg-neon/15 text-neon" : "text-zinc-400 hover:text-zinc-200"}`}><BoxIcon size={12} />3D</button>
              <button type="button" onClick={() => setViewMode("plan")} aria-pressed={!show3d} className={`flex items-center gap-1 rounded px-2 py-1 text-[11px] font-semibold transition-colors ${!show3d ? "bg-neon/15 text-neon" : "text-zinc-400 hover:text-zinc-200"}`}><LayoutDashboard size={12} />План</button>
            </div>
          )}
          <button type="button" onClick={onReset} className="system-tool-btn flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-zinc-400 hover:bg-white/5 hover:text-neon" title="Сбросить к игровому сценарию"><RotateCcw size={13} /><span className="hidden sm:inline">Сброс</span></button>
        </div>
      </div>

      <div
        ref={frameRef}
        className="system-room-viewport relative w-full select-none overflow-hidden bg-[#03080a]"
        style={{ aspectRatio: `${PLAN_W} / ${PLAN_H}`, touchAction: calibrationMode ? "none" : "auto" }}
        onPointerMove={drag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        {show3d && <Room3D zones={zones} lighting={lighting} selectedZoneId={selectedZoneId} onZoneClick={onZoneClick} />}

        {/* Plan title overlay (2D plan mode only) */}
        {!show3d && (
        <div className="system-plan-title">
          <div className="system-plan-title-main">{calibrationMode ? "Настройка маркеров" : "План размещения подсветки"}</div>
          <div className="system-plan-title-sub">Вид сверху</div>
        </div>
        )}

        {!show3d && (
        <svg
          viewBox={`0 0 ${PLAN_W} ${PLAN_H}`}
          className="absolute inset-0 h-full w-full"
          preserveAspectRatio="xMidYMid meet"
          aria-label="План размещения подсветки игровой комнаты, вид сверху"
          role="img"
        >
          <defs>
            <filter id={`${uid}-glow`} x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="6" result="blur1" />
              <feGaussianBlur stdDeviation="14" result="blur2" />
              <feMerge>
                <feMergeNode in="blur2" />
                <feMergeNode in="blur1" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id={`${uid}-soft`} x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="3" />
            </filter>
            <linearGradient id={`${uid}-floor`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0d1a1c" />
              <stop offset="100%" stopColor="#08120f" />
            </linearGradient>
          </defs>

          {/* Background */}
          <rect width={PLAN_W} height={PLAN_H} fill="#03080a" />
          <rect x="8" y="8" width={PLAN_W - 16} height={PLAN_H - 16} rx="10" fill="#060d0f" stroke="#1a2e24" strokeWidth="1" />

          {/* Room floor */}
          <rect x={WALL.x} y={WALL.y} width={WALL.w} height={WALL.h} rx="6" fill={`url(#${uid}-floor)`} />

          {/* Perimeter LED line (base glow, always visible as structure) */}
          <rect
            x={WALL.x + 3}
            y={WALL.y + 3}
            width={WALL.w - 6}
            height={WALL.h - 6}
            rx="4"
            fill="none"
            stroke="#22c55e"
            strokeWidth="2"
            strokeOpacity="0.25"
          />

          {/* Grid lines for depth */}
          <g stroke="#ffffff" strokeOpacity="0.03" strokeWidth="1">
            {Array.from({ length: 13 }).map((_, i) => (
              <line key={`v${i}`} x1={WALL.x + (i * WALL.w) / 12} y1={WALL.y} x2={WALL.x + (i * WALL.w) / 12} y2={WALL.y + WALL.h} />
            ))}
            {Array.from({ length: 9 }).map((_, i) => (
              <line key={`h${i}`} x1={WALL.x} y1={WALL.y + (i * WALL.h) / 8} x2={WALL.x + WALL.w} y2={WALL.y + (i * WALL.h) / 8} />
            ))}
          </g>

          {/* --- Furniture (static) --- */}
          {/* Top shelving (Zone 3 area) */}
          <g fill="#16241f" stroke="#2d4a3a" strokeWidth="1.5">
            <rect x="190" y="78" width="420" height="26" rx="3" />
            <line x1="190" y1="91" x2="610" y2="91" stroke="#2d4a3a" strokeWidth="1" />
            {[230, 310, 390, 470, 550].map((x) => (
              <line key={x} x1={x} y1="78" x2={x} y2="104" stroke="#2d4a3a" strokeWidth="1" />
            ))}
          </g>

          {/* Left shelving column (Zone 2 area) */}
          <g fill="#16241f" stroke="#2d4a3a" strokeWidth="1.5">
            <rect x="82" y="155" width="24" height="150" rx="3" />
            <line x1="94" y1="155" x2="94" y2="305" stroke="#2d4a3a" strokeWidth="1" />
            {[190, 225, 260, 295].map((y) => (
              <line key={y} x1="82" y1={y} x2="106" y2={y} stroke="#2d4a3a" strokeWidth="1" />
            ))}
          </g>

          {/* Right TV wall (Zone 5 area) */}
          <g>
            <rect x="618" y="168" width="74" height="74" rx="4" fill="#0b1a20" stroke="#2d4a5a" strokeWidth="2" />
            <rect x="624" y="174" width="62" height="62" rx="2" fill="#0e2430" stroke="#3a6a8a" strokeWidth="1" />
            <path d="M630 225 L645 200 L658 216 L670 188 L682 225 Z" fill="#4a9aba" fillOpacity="0.35" />
            {/* TV stand (Zone 4) */}
            <rect x="616" y="308" width="78" height="54" rx="4" fill="#16241f" stroke="#2d4a3a" strokeWidth="1.5" />
            <line x1="616" y1="335" x2="694" y2="335" stroke="#2d4a3a" strokeWidth="1" />
            {/* Speakers */}
            <rect x="628" y="252" width="16" height="50" rx="2" fill="#16241f" stroke="#2d4a3a" strokeWidth="1" />
            <rect x="666" y="252" width="16" height="50" rx="2" fill="#16241f" stroke="#2d4a3a" strokeWidth="1" />
          </g>

          {/* Desk (Zone 1) */}
          <g>
            <rect x="238" y="228" width="124" height="52" rx="4" fill="#1a2a30" stroke="#3a5a66" strokeWidth="2" />
            <rect x="252" y="236" width="46" height="30" rx="2" fill="#0e1a22" stroke="#4a7a8a" strokeWidth="1.5" />
            <rect x="304" y="236" width="46" height="30" rx="2" fill="#0e1a22" stroke="#4a7a8a" strokeWidth="1.5" />
            <circle cx="300" cy="264" r="8" fill="#2a4a5a" stroke="#4a8aaa" strokeWidth="1.5" />
          </g>

          {/* Chair */}
          <g>
            <ellipse cx="300" cy="305" rx="22" ry="14" fill="#243038" stroke="#4a6a76" strokeWidth="1.5" />
            <path d="M300 291 v-8" stroke="#4a6a76" strokeWidth="3" strokeLinecap="round" />
          </g>

          {/* Rug */}
          <ellipse cx="400" cy="300" rx="140" ry="72" fill="#13202a" stroke="#2a4050" strokeWidth="1" strokeOpacity="0.7" />

          {/* Sofa (Zone 7) */}
          <g>
            <rect x="298" y="398" width="204" height="48" rx="8" fill="#243440" stroke="#4a6a7c" strokeWidth="2" />
            <rect x="306" y="404" width="60" height="24" rx="5" fill="#2e4250" stroke="#5a7a8c" strokeWidth="1" />
            <rect x="374" y="404" width="60" height="24" rx="5" fill="#2e4250" stroke="#5a7a8c" strokeWidth="1" />
            <rect x="442" y="404" width="52" height="24" rx="5" fill="#2e4250" stroke="#5a7a8c" strokeWidth="1" />
          </g>

          {/* Coffee table */}
          <rect x="368" y="350" width="64" height="30" rx="4" fill="#1e2c34" stroke="#3a5a66" strokeWidth="1.5" />

          {/* Plants */}
          {[
            [140, 130],
            [660, 130],
            [140, 400],
            [660, 420],
          ].map(([cx, cy]) => (
            <g key={`${cx}-${cy}`}>
              <circle cx={cx} cy={cy} r="16" fill="#1a3a24" stroke="#2d5a38" strokeWidth="1.5" />
              <circle cx={cx} cy={cy} r="10" fill="#22c55e" fillOpacity="0.2" />
              <path d={`M${cx} ${cy - 12} l4 6 h-8 Z`} fill="#2d5a38" />
            </g>
          ))}

          {/* --- Interactive LED zone lighting --- */}
          {zones.map((zone) => {
            const light = lighting[zone.id];
            const active = isZoneActive(light);
            const color = light?.color || zone.defaultColor;
            const isSelected = selectedZoneId === zone.id;
            const [tx, ty] = zone.planPos;
            const opacity = active ? Math.max(0.25, (light?.brightness || 80) / 100) : 0;

            return (
              <g key={zone.id} opacity={opacity} className="system-zone-light-group">
                {/* LED strip glow */}
                {zone.planPath && (
                  <>
                    <path
                      d={zone.planPath}
                      fill="none"
                      stroke={color}
                      strokeWidth={isSelected ? 12 : 9}
                      strokeOpacity="0.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      filter={`url(#${uid}-glow)`}
                      style={{ mixBlendMode: "screen" }}
                    />
                    <path
                      d={zone.planPath}
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth={isSelected ? 3.5 : 2.5}
                      strokeOpacity="0.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      filter={`url(#${uid}-soft)`}
                    />
                    <path
                      d={zone.planPath}
                      fill="none"
                      stroke={color}
                      strokeWidth={isSelected ? 2.5 : 1.8}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </>
                )}

                {/* Zone pin */}
                <circle
                  cx={tx}
                  cy={ty}
                  r={isSelected ? 9 : 7}
                  fill={color}
                  stroke="#ffffff"
                  strokeWidth="2"
                  filter={`url(#${uid}-soft)`}
                  style={{ pointerEvents: calibrationMode ? "all" : "none", cursor: calibrationMode ? "move" : undefined }}
                  onPointerDown={calibrationMode ? (event) => startDrag(event, zone.id, "target") : undefined}
                />
                {active && (
                  <circle cx={tx} cy={ty} r="14" fill="none" stroke={color} strokeWidth="1.5" strokeOpacity="0.5" className="system-pin-pulse" />
                )}
                {isSelected && (
                  <circle cx={tx} cy={ty} r="15" fill="none" stroke="#ffffff" strokeWidth="1" strokeOpacity="0.7" strokeDasharray="3 3" />
                )}
              </g>
            );
          })}
        </svg>
        )}

        {/* HTML badges for zones (numbered, with labels) — 2D plan mode */}
        {!show3d && zones.map((zone) => {
          const light = lighting[zone.id];
          const active = isZoneActive(light);
          const color = light?.color || zone.defaultColor;
          const selected = selectedZoneId === zone.id;
          const hovered = hoveredZoneId === zone.id;
          const [bx, by] = zone.planPos;
          const showLabel = selected || hovered || calibrationMode;

          return (
            <div
              key={`badge-${zone.id}`}
              className={`system-floating-badge-wrap absolute -translate-x-1/2 -translate-y-1/2 ${calibrationMode ? "cursor-move" : ""}`}
              style={{
                left: `${(bx / PLAN_W) * 100}%`,
                top: `${(by / PLAN_H) * 100}%`,
                zIndex: selected ? 20 : hovered ? 19 : 10,
              }}
              onPointerDown={calibrationMode ? (event) => startDrag(event, zone.id, "badge") : undefined}
              onMouseEnter={() => setHoveredZoneId(zone.id)}
              onMouseLeave={() => setHoveredZoneId(null)}
            >
              <button
                type="button"
                onClick={() => onZoneClick(zone.id)}
                className={`system-room-badge group flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left backdrop-blur-md transition-all ${
                  active ? "bg-[#06140ce8]" : "bg-[#060e11df] opacity-90"
                } ${showLabel ? "scale-100" : "scale-90 sm:scale-100"}`}
                style={{ borderColor: active || calibrationMode ? color : "#819097", boxShadow: active ? `0 0 18px ${color}55` : undefined }}
                aria-pressed={active}
                aria-label={calibrationMode ? `Перетащить метку зоны ${zone.name}` : `Зона ${zone.number}: ${zone.name}. Нажмите для включения или выключения`}
              >
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full font-display text-xs font-black text-black" style={{ backgroundColor: active || calibrationMode ? color : "#697981" }}>{zone.number}</span>
                {showLabel && (
                  <span className="flex min-w-0 flex-col leading-tight">
                    <span className="max-w-36 truncate font-display text-[10px] font-bold text-white sm:text-[11px]">{zone.badgeLabel}</span>
                    {zone.length && <span className="hidden max-w-40 truncate text-[9px] text-zinc-400 sm:block">{zone.length}</span>}
                  </span>
                )}
              </button>
            </div>
          );
        })}

        {calibrationMode && (
          <div className="pointer-events-none absolute bottom-3 left-3 z-30 rounded-md border border-neon/30 bg-black/75 px-3 py-2 text-[10px] leading-relaxed text-white shadow-lg backdrop-blur">
            <span className="font-bold text-neon">Калибровка:</span> перетаскивайте номера зон по плану помещения.
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3 text-[10px] text-zinc-500">
        <span>{show3d ? "Интерактивная 3D-модель · зоны кликабельны, сцену можно вращать" : "Схема вид сверху · подсветка показана условно"}</span>
        <span>{litCount} / {zones.length} зон активны</span>
      </div>
    </div>
  );
}
