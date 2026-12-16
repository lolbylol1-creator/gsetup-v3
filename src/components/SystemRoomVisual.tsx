import { useEffect, useRef, useState } from "react";
import { isZoneActive, type RoomLighting, type SystemZoneConfig, type SystemZoneId } from "../data/systemExperience";
import Room3D from "./Room3D";

interface SystemRoomVisualProps {
  zones: SystemZoneConfig[];
  lighting: RoomLighting;
  selectedZoneId: SystemZoneId;
  onZoneClick: (id: SystemZoneId) => void;
  onReset: () => void;
  calibrationMode?: boolean;
  onZonePositionChange?: (id: SystemZoneId, pos: [number, number]) => void;
}

// The 3D scene uses one fixed 800 x 560 coordinate system for zone buttons, so
// markers keep their place regardless of screen size.
const PLAN_W = 800;
const PLAN_H = 560;

/*
 * Производительность: сцена — это несколько сотен 3D-слоёв браузера. Держать
 * её собранной и композитимой, пока блок вне экрана (особенно во время скролла
 * на телефоне), дорого. Поэтому два порога:
 *  — mountNear: монтируем Room3D один раз, когда до блока остаётся ~1 экран;
 *  — active: пока блок не виден, у сцены display:none (нулевой рендер-бюджет),
 *    при возврате на экран всё оживает без потери состояния камеры.
 */
export default function SystemRoomVisual({
  zones,
  lighting,
  selectedZoneId,
  onZoneClick,
  onReset,
  calibrationMode = false,
  onZonePositionChange,
}: SystemRoomVisualProps) {
  const shellRef = useRef<HTMLDivElement>(null);
  const [mountNear, setMountNear] = useState(false);
  const [active, setActive] = useState(false);
  const litCount = zones.filter((zone) => isZoneActive(lighting[zone.id])).length;

  useEffect(() => {
    const el = shellRef.current;
    if (!el) return;
    let nearObserver: IntersectionObserver | undefined;
    const onScreenObserver = new IntersectionObserver(
      ([entry]) => setActive(entry.isIntersecting),
      { rootMargin: "160px 0px" },
    );
    onScreenObserver.observe(el);
    nearObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setMountNear(true);
          nearObserver?.disconnect();
        }
      },
      { rootMargin: "1000px 0px" },
    );
    nearObserver.observe(el);
    return () => {
      onScreenObserver.disconnect();
      nearObserver?.disconnect();
    };
  }, []);

  return (
    <div ref={shellRef} className={`system-room-shell relative overflow-hidden rounded-2xl border border-line bg-[#04080a] shadow-[0_0_50px_rgba(0,0,0,0.8)] ${calibrationMode ? "is-calibrating" : ""}`}>
      {/* Без backdrop-blur: полупрозрачный фон над сотнями 3D-слоёв заставляет
          браузер пересчитывать blur каждый кадр скролла — на телефонах это
          главный источник лагов. Плотный непрозрачный фон выглядит так же. */}
      <div className="system-room-bar flex items-center justify-between border-b border-white/5 bg-[#0a1114] px-4 py-2.5">
        <div className="flex items-center gap-2 text-[11px] text-zinc-400">
          <span className={`h-2 w-2 rounded-full transition-colors ${litCount ? "bg-neon shadow-[0_0_8px_#91EF4D]" : "bg-zinc-600"}`} />
          <span className="font-semibold text-zinc-200">{calibrationMode ? "Настройка кнопок зон" : "3D-модель комнаты"}</span>
          <span className="text-zinc-500">· {litCount} из {zones.length}</span>
        </div>
        <div className="flex items-center gap-1.5">
          {calibrationMode && <span className="hidden items-center gap-1 text-[10px] text-neon sm:flex">Перетаскивайте кнопки зон</span>}
          <button type="button" onClick={onReset} className="system-tool-btn flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-zinc-400 hover:bg-white/5 hover:text-neon" title="Сбросить к игровому сценарию">
            Сброс
          </button>
        </div>
      </div>

      <div
        className="system-room-viewport relative w-full select-none overflow-hidden bg-[#03080a]"
        style={{ aspectRatio: `${PLAN_W} / ${PLAN_H}`, touchAction: calibrationMode ? "none" : "auto" }}
      >
        {mountNear && (
          <Room3D
            zones={zones}
            lighting={lighting}
            selectedZoneId={selectedZoneId}
            onZoneClick={onZoneClick}
            calibrationMode={calibrationMode}
            onZonePositionChange={onZonePositionChange}
            active={active}
          />
        )}

        {calibrationMode && (
          <div className="pointer-events-none absolute left-3 top-3 z-30 rounded-md border border-neon/30 bg-black/75 px-3 py-2 text-[10px] leading-relaxed text-white shadow-lg backdrop-blur">
            <span className="font-bold text-neon">Редактирование кнопок:</span> тяните номер к нужной зоне — он привяжется к ней на 3D-модели.
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3 text-[10px] text-zinc-500">
        <span>Интерактивная 3D-модель · зоны кликабельны, сцена вращается на 360°</span>
        <span>{litCount} / {zones.length} зон активны</span>
      </div>
    </div>
  );
}
