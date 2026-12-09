import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { Minus, Plus, RotateCcw } from "lucide-react";
import { isZoneActive, type RoomLighting, type SystemZoneConfig, type SystemZoneId } from "../data/systemExperience";

interface Room3DProps {
  zones: SystemZoneConfig[];
  lighting: RoomLighting;
  selectedZoneId: SystemZoneId;
  onZoneClick: (id: SystemZoneId) => void;
}

/*
 * Interactive CSS-3D room ("dollhouse" view).
 * Coordinate system: X right (±340), Z toward viewer (±200), Y up = negative CSS Y.
 * Floor plane Y=0, ceiling Y=-220. The layout mirrors the top-down plan from
 * SystemRoomVisual (mapping: X = plan.x - 400, Z = plan.y - 260), so zone anchors
 * follow the same planPos data the admin calibration edits.
 */

const ROOM_W = 680;
const ROOM_D = 400;
const WALL_H = 220;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

const DEFAULT_VIEW = { rx: -62, rz: -26, zoom: 1 };

// Badge anchor height (negative CSS Y) per zone id; X/Z come from zone.planPos.
const BADGE_Y: Record<string, number> = {
  gaming: -150,
  cabinets: -95,
  ceiling: -208,
  "tv-area": -75,
  television: -150,
  floor: -28,
  relax: -125,
};

interface FaceProps {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  rot?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

function Face({ x, y, z, w, h, rot, style, children }: FaceProps) {
  return (
    <div
      className="r3d-face"
      style={{
        width: w,
        height: h,
        marginLeft: -w / 2,
        marginTop: -h / 2,
        transform: `translate3d(${x}px, ${y}px, ${z}px)${rot ? ` ${rot}` : ""}`,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

interface BoxProps {
  x: number;
  z: number;
  w: number;
  d: number;
  y?: number;
  h: number;
  top: string;
  front: string;
  side?: string;
  back?: string;
  left?: string;
  right?: string;
  radius?: number;
}

function Box({ x, z, w, d, y = 0, h, top, front, side = "#111d22", back, left, right, radius = 0 }: BoxProps) {
  const yc = -(y + h / 2);
  const r = radius ? { borderRadius: radius } : undefined;
  return (
    <>
      <Face x={x} y={-(y + h)} z={z} w={w} h={d} rot="rotateX(90deg)" style={{ background: top, ...r }} />
      <Face x={x} y={yc} z={z + d / 2} w={w} h={h} style={{ background: front, ...r }} />
      <Face x={x} y={yc} z={z - d / 2} w={w} h={h} rot="rotateY(180deg)" style={{ background: back ?? side, ...r }} />
      <Face x={x - w / 2} y={yc} z={z} w={d} h={h} rot="rotateY(-90deg)" style={{ background: left ?? side, ...r }} />
      <Face x={x + w / 2} y={yc} z={z} w={d} h={h} rot="rotateY(90deg)" style={{ background: right ?? side, ...r }} />
    </>
  );
}

/*
 * Mirrors the CSS camera chain (scale → rotateX → rotateY → perspective 1500px,
 * perspective-origin 50% 40%, scene anchored at 50% 50%) so HTML badges can be
 * placed in a plain 2D overlay exactly over their 3D anchor points.
 */
function project3DToScreen(
  px: number,
  py: number,
  pz: number,
  view: { rx: number; rz: number },
  scale: number,
  viewportW: number,
): [number, number] {
  const PERSP = 1500;
  const H = viewportW * (560 / 800); // matches the 800x560 aspect ratio of the viewport
  const rx = (view.rx * Math.PI) / 180;
  const ry = (view.rz * Math.PI) / 180;
  // rotateY (room spin around its vertical axis)
  const x1 = Math.cos(ry) * px + Math.sin(ry) * pz;
  const y1 = py;
  const z1 = -Math.sin(ry) * px + Math.cos(ry) * pz;
  // rotateX (camera tilt)
  const y2 = Math.cos(rx) * y1 - Math.sin(rx) * z1;
  const z2 = Math.sin(rx) * y1 + Math.cos(rx) * z1;
  const cx = x1 * scale;
  const cy = y2 * scale;
  const cz = z2 * scale;
  const k = clamp(PERSP / (PERSP - cz), 0.3, 3);
  const sx = viewportW / 2 + cx * k;
  const sy = H * 0.4 + (H * 0.1 + cy) * k;
  return [sx, sy];
}

export default function Room3D({ zones, lighting, selectedZoneId, onZoneClick }: Room3DProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState(DEFAULT_VIEW);
  const [baseZoom, setBaseZoom] = useState(1);
  const [viewportW, setViewportW] = useState(0);
  const [hoveredZoneId, setHoveredZoneId] = useState<SystemZoneId | null>(null);
  const viewRef = useRef(view);
  viewRef.current = view;
  const dragRef = useRef<{ px: number; py: number; rx: number; rz: number } | null>(null);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchDistRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const pendingRef = useRef<{ rx?: number; rz?: number } | null>(null);

  // Fit the room into the viewport width.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const update = () => {
      setBaseZoom(clamp(el.clientWidth / 940, 0.4, 0.92));
      setViewportW(el.clientWidth);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Wheel zoom (non-passive so the page does not scroll).
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      setView((v) => ({ ...v, zoom: clamp(v.zoom * Math.exp(-event.deltaY * 0.0012), 0.55, 1.7) }));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  useEffect(() => () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); }, []);

  const scheduleRotation = (rx?: number, rz?: number) => {
    pendingRef.current = { ...(pendingRef.current || {}), ...(rx !== undefined ? { rx } : {}), ...(rz !== undefined ? { rz } : {}) };
    if (rafRef.current !== null) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const patch = pendingRef.current;
      pendingRef.current = null;
      if (patch) setView((v) => ({ ...v, ...patch }));
    });
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointersRef.current.size === 2) {
      const [a, b] = [...pointersRef.current.values()];
      pinchDistRef.current = Math.hypot(a.x - b.x, a.y - b.y);
      dragRef.current = null;
      return;
    }
    dragRef.current = { px: event.clientX, py: event.clientY, rx: viewRef.current.rx, rz: viewRef.current.rz };
    rootRef.current?.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(event.pointerId)) return;
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointersRef.current.size === 2) {
      const [a, b] = [...pointersRef.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDistRef.current) {
        const factor = dist / pinchDistRef.current;
        setView((v) => ({ ...v, zoom: clamp(v.zoom * factor, 0.55, 1.7) }));
      }
      pinchDistRef.current = dist;
      return;
    }
    const drag = dragRef.current;
    if (!drag) return;
    const dx = event.clientX - drag.px;
    const dy = event.clientY - drag.py;
    scheduleRotation(clamp(drag.rx + dy * 0.32, -86, -34), clamp(drag.rz + dx * 0.32, -60, 60));
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(event.pointerId);
    if (pointersRef.current.size < 2) pinchDistRef.current = null;
    if (pointersRef.current.size === 0) dragRef.current = null;
  };

  const opacityFor = (id: SystemZoneId) => {
    const light = lighting[id];
    if (!isZoneActive(light)) return 0;
    return clamp((light.brightness || 80) / 100, 0.25, 1);
  };
  const colorFor = (id: SystemZoneId) => lighting[id]?.color || zones.find((zone) => zone.id === id)?.defaultColor || "#91EF4D";

  const scale = view.zoom * baseZoom;
  const total = zones.length;
  const litCount = zones.filter((zone) => isZoneActive(lighting[zone.id])).length;

  // Dollhouse: fade a side wall (and its trim) when the camera swings past it.
  const fadeRight = view.rz < -28 ? clamp(1 - (-view.rz - 28) / 22, 0, 1) : 1;
  const fadeLeft = view.rz > 28 ? clamp(1 - (view.rz - 28) / 22, 0, 1) : 1;

  // Per-zone glow helpers.
  const zone = (id: SystemZoneId) => ({ op: opacityFor(id), color: colorFor(id) });
  const stripShadow = (color: string, selected: boolean) =>
    `0 0 ${selected ? 16 : 10}px ${color}, 0 0 ${selected ? 42 : 30}px ${color}99`;

  const gaming = zone("gaming");
  const cabinets = zone("cabinets");
  const ceiling = zone("ceiling");
  const tvArea = zone("tv-area");
  const television = zone("television");
  const floorZone = zone("floor");
  const relax = zone("relax");
  const gamingActive = gaming.op > 0;
  const televisionActive = television.op > 0;
  const relaxActive = relax.op > 0;
  const screenBg = (c: string, active: boolean) =>
    active
      ? `linear-gradient(150deg, ${c}59 0%, ${c}18 45%, transparent 70%), linear-gradient(#101f2a, #0a131b)`
      : "linear-gradient(#101f2a, #0a131b)";

  const pulseRing = (id: SystemZoneId, ax: number, az: number, color: string, op: number, size = 66) =>
    op > 0 && (
      <Face key={`pulse-${id}`} x={ax} y={0.8} z={az} w={size} h={size} rot="rotateX(90deg)" style={{ opacity: op }}>
        <span className="r3d-pulse" style={{ borderColor: color }} />
      </Face>
    );

  return (
    <div
      ref={rootRef}
      className="r3d-viewport absolute inset-0 cursor-grab select-none active:cursor-grabbing"
      style={{ touchAction: "none" }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      aria-label={`Интерактивная 3D-модель игровой комнаты. Зон освещения: ${total}, включено ${litCount}. Перетаскивайте для вращения, колесо мыши или щипок для масштаба. Номера зон кликабельны.`}
    >
      <div className="r3d-perspective">
        <div className="r3d-scene" style={{ transform: `scale(${scale}) rotateX(${view.rx}deg) rotateY(${view.rz}deg)` }}>
          {/* ---------- Floor ---------- */}
          <Face
            x={0}
            y={0}
            z={0}
            w={ROOM_W}
            h={ROOM_D}
            rot="rotateX(90deg)"
            style={{
              background:
                "radial-gradient(120% 90% at 50% 42%, #0e1e24 0%, #0a161b 55%, #071013 100%)",
              boxShadow: "0 30px 60px rgba(0,0,0,0.65)",
            }}
          />
          <Face
            x={0}
            y={0.4}
            z={0}
            w={ROOM_W - 8}
            h={ROOM_D - 8}
            rot="rotateX(90deg)"
            style={{
              background:
                "repeating-linear-gradient(0deg, rgba(255,255,255,0.022) 0 1px, transparent 1px 50px), repeating-linear-gradient(90deg, rgba(255,255,255,0.022) 0 1px, transparent 1px 50px)",
            }}
          />

          {/* ---------- Walls ---------- */}
          <Face
            x={0}
            y={-WALL_H / 2}
            z={-ROOM_D / 2}
            w={ROOM_W}
            h={WALL_H}
            style={{ background: "linear-gradient(#0d181d 0%, #0a1317 70%, #081014 100%)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.05)" }}
          />
          <Face
            x={-ROOM_W / 2}
            y={-WALL_H / 2}
            z={0}
            w={ROOM_D}
            h={WALL_H}
            rot="rotateY(90deg)"
            style={{ background: "linear-gradient(#0c161b 0%, #091217 75%, #070f12 100%)", opacity: fadeLeft }}
          />
          <Face
            x={ROOM_W / 2}
            y={-WALL_H / 2}
            z={0}
            w={ROOM_D}
            h={WALL_H}
            rot="rotateY(-90deg)"
            style={{ background: "linear-gradient(#0c161b 0%, #091217 75%, #070f12 100%)", opacity: fadeRight }}
          />
          {/* Baseboards */}
          <Face x={0} y={-5} z={-ROOM_D / 2 + 2} w={ROOM_W - 4} h={9} style={{ background: "#0c171c" }} />
          <Face x={-ROOM_W / 2 + 2} y={-5} z={0} w={ROOM_D - 4} h={9} rot="rotateY(90deg)" style={{ background: "#0c171c", opacity: fadeLeft }} />
          <Face x={ROOM_W / 2 - 2} y={-5} z={0} w={ROOM_D - 4} h={9} rot="rotateY(-90deg)" style={{ background: "#0c171c", opacity: fadeRight }} />

          {/* Wall brand */}
          <Face x={0} y={-165} z={-198} w={320} h={64} style={{ display: "grid", placeItems: "center" }}>
            <span className="r3d-wall-brand">GSETUP</span>
          </Face>

          {/* Rug */}
          <Face
            x={0}
            y={0.7}
            z={40}
            w={280}
            h={144}
            rot="rotateX(90deg)"
            style={{ background: "radial-gradient(60% 60% at 50% 45%, #16303a 0%, #0e1c24 70%, transparent 100%)", borderRadius: "50%", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.05)" }}
          />

          {/* ---------- Furniture ---------- */}
          {/* Media bench along the back wall */}
          <Box x={0} z={-169} w={420} d={26} h={50} top="#2a4034" front="#1e322a" side="#16281f" />
          {/* Left bookcase */}
          <Box x={-306} z={-30} w={24} d={150} h={147} top="#283e32" front="#1c2f26" side="#142419" />
          {/* Desk + chair */}
          <Box x={-100} z={-6} w={124} d={52} h={69} top="#31495a" front="#243a48" side="#1a2c38" />
          {/* Monitors (screens glow with the gaming zone) */}
          {[-128, -66].map((mx) => (
            <Box key={`mon-${mx}`} x={mx} z={-24} w={52} d={7} y={69} h={46} top="#12232e" front={screenBg(gaming.color, gamingActive)} side="#0e1a24" back="#0e1a24" left="#0e1a24" right="#0e1a24" />
          ))}
          {/* Chair */}
          <Box x={-100} z={45} w={44} d={44} h={42} top="#374a58" front="#2a3c49" side="#20303c" />
          <Box x={-100} z={64} w={44} d={10} y={42} h={46} top="#374a58" front="#2a3c49" side="#20303c" />
          {/* Sofa */}
          <Box x={0} z={162} w={204} d={48} h={30} top="#3a5264" front="#2e4454" side="#243646" />
          <Box x={0} z={181} w={204} d={12} y={30} h={46} top="#3a5264" front="#2e4454" side="#243646" />
          {[-62, 0, 62].map((cx) => (
            <Box key={`cushion-${cx}`} x={cx} z={158} w={58} d={34} y={30} h={11} top="#456170" front="#38536a" side="#2e4456" radius={6} />
          ))}
          {/* Coffee table */}
          <Box x={20} z={105} w={64} d={30} h={41} top="#28414f" front="#1e3440" side="#182a34" />
          {/* TV stand */}
          <Box x={255} z={75} w={78} d={54} h={50} top="#2a4034" front="#1e322a" side="#16281f" />
          {/* TV panel (screen faces into the room) */}
          <Box x={296} z={-55} w={74} d={8} y={55} h={64} top="#12232e" front="#0e1a24" side="#0e1a24" back="#0e1a24" left="#0e1a24" right="#0e1a24" />
          {/* Speakers */}
          {[236, 274].map((sx) => (
            <Box key={`spk-${sx}`} x={sx} z={17} w={14} d={14} h={58} top="#203544" front="#182a38" side="#122230" radius={4} />
          ))}
          {/* Floor lamp */}
          <Box x={150} z={120} w={6} d={6} h={140} top="#13202a" front="#0e1a22" side="#0b141b" />
          <Box x={150} z={120} w={20} d={20} y={140} h={18} top={relax.color} front={relax.color} side={relax.color} back={relax.color} left={relax.color} right={relax.color} radius={9} />
          {/* Plants */}
          {[[-260, -130], [260, -130], [-260, 140], [260, 160]].map(([px, pz]) => (
            <Box key={`plant-${px}-${pz}`} x={px} z={pz} w={18} d={18} h={14} top="#1c3324" front="#14281b" side="#0f1f15" radius={3} />
          ))}
          {[[-260, -130], [260, -130], [-260, 140], [260, 160]].map(([px, pz]) => (
            <Box key={`bush-${px}-${pz}`} x={px} z={pz} w={28} d={28} y={14} h={22} top="#1e4029" front="#173523" side="#122a1b" radius={12} />
          ))}

          {/* ---------- Zone 1: gaming desk ---------- */}
          <Face x={-100} y={-72} z={-30} w={118} h={3} style={{ background: gaming.color, opacity: gaming.op, boxShadow: stripShadow(gaming.color, selectedZoneId === "gaming") }} />
          {[-128, -66].map((mx) => (
            <Face
              key={`mglow-${mx}`}
              x={mx}
              y={-97}
              z={-31}
              w={58}
              h={46}
              style={{ background: `radial-gradient(closest-side, ${gaming.color}66, ${gaming.color}22 55%, transparent 78%)`, opacity: gamingActive ? gaming.op * 0.55 : 0 }}
            />
          ))}
          {/* Desk underglow */}
          <Face x={-100} y={-3} z={-6} w={128} h={58} rot="rotateX(90deg)" style={{ background: `radial-gradient(closest-side, ${gaming.color}4d, transparent 80%)`, opacity: gamingActive ? gaming.op * 0.5 : 0 }} />

          {/* ---------- Zone 2: cabinets / shelves (left wall) ---------- */}
          {[36, 71, 106, 141].map((sy) => (
            <Face key={`shelf-${sy}`} x={-306} y={-sy} z={-30} w={26} h={148} rot="rotateX(90deg)" style={{ background: "#1d2f26" }} />
          ))}
          {[40, 75, 110, 145].map((ly) => (
            <Face key={`led-${ly}`} x={-336} y={-ly} z={-30} w={146} h={3} rot="rotateY(90deg)" style={{ background: cabinets.color, opacity: cabinets.op * fadeLeft, boxShadow: stripShadow(cabinets.color, selectedZoneId === "cabinets") }} />
          ))}
          <Face x={-338} y={-85} z={-30} w={210} h={160} rot="rotateY(90deg)" style={{ background: `radial-gradient(closest-side, ${cabinets.color}2e, transparent 80%)`, opacity: cabinets.op * fadeLeft }} />

          {/* ---------- Zone 3: ceiling perimeter ---------- */}
          <Face x={0} y={-216} z={-197} w={672} h={4} style={{ background: ceiling.color, opacity: ceiling.op, boxShadow: stripShadow(ceiling.color, selectedZoneId === "ceiling") }} />
          <Face x={0} y={-216} z={197} w={672} h={4} style={{ background: ceiling.color, opacity: ceiling.op, boxShadow: stripShadow(ceiling.color, selectedZoneId === "ceiling") }} />
          <Face x={-335} y={-216} z={0} w={392} h={4} rot="rotateY(90deg)" style={{ background: ceiling.color, opacity: ceiling.op, boxShadow: stripShadow(ceiling.color, selectedZoneId === "ceiling") }} />
          <Face x={335} y={-216} z={0} w={392} h={4} rot="rotateY(-90deg)" style={{ background: ceiling.color, opacity: ceiling.op, boxShadow: stripShadow(ceiling.color, selectedZoneId === "ceiling") }} />
          <Face x={0} y={-150} z={0} w={640} h={380} rot="rotateX(90deg)" style={{ background: `radial-gradient(closest-side, ${ceiling.color}26, ${ceiling.color}0f 55%, transparent 85%)`, opacity: ceiling.op }} />

          {/* ---------- Zone 4: TV area bars ---------- */}
          {[232, 278].map((bx) => (
            <Face key={`bar-${bx}`} x={bx} y={-54} z={75} w={26} h={5} style={{ background: tvArea.color, opacity: tvArea.op, boxShadow: stripShadow(tvArea.color, selectedZoneId === "tv-area") }} />
          ))}
          <Face x={255} y={-50.5} z={75} w={72} h={48} rot="rotateX(90deg)" style={{ background: `radial-gradient(closest-side, ${tvArea.color}40, transparent 82%)`, opacity: tvArea.op }} />

          {/* ---------- Zone 5: TV backlight ---------- */}
          <Face x={291} y={-87} z={-55} w={70} h={58} rot="rotateY(-90deg)" style={{ background: screenBg(television.color, televisionActive), boxShadow: televisionActive ? `0 0 26px ${television.color}aa` : undefined, opacity: television.op || 1 }} />
          <Face x={338} y={-95} z={-55} w={130} h={110} rot="rotateY(-90deg)" style={{ background: `radial-gradient(closest-side, ${television.color}30, transparent 82%)`, opacity: televisionActive ? television.op * fadeRight : 0 }} />

          {/* ---------- Zone 6: floor skirting ---------- */}
          <Face x={0} y={-2} z={-195} w={668} h={3} style={{ background: floorZone.color, opacity: floorZone.op * 0.9, boxShadow: stripShadow(floorZone.color, selectedZoneId === "floor") }} />
          <Face x={0} y={-2} z={195} w={668} h={3} style={{ background: floorZone.color, opacity: floorZone.op * 0.9, boxShadow: stripShadow(floorZone.color, selectedZoneId === "floor") }} />
          <Face x={-335} y={-2} z={0} w={388} h={3} rot="rotateY(90deg)" style={{ background: floorZone.color, opacity: floorZone.op * 0.9, boxShadow: stripShadow(floorZone.color, selectedZoneId === "floor") }} />
          <Face x={335} y={-2} z={0} w={388} h={3} rot="rotateY(-90deg)" style={{ background: floorZone.color, opacity: floorZone.op * 0.9, boxShadow: stripShadow(floorZone.color, selectedZoneId === "floor") }} />

          {/* ---------- Zone 7: relax floor lamp ---------- */}
          <Face x={150} y={0.9} z={120} w={130} h={130} rot="rotateX(90deg)" style={{ background: `radial-gradient(closest-side, ${relax.color}4d, ${relax.color}1a 55%, transparent 85%)`, opacity: relax.op }} />
          {relaxActive && (
            <Face x={150} y={-150} z={120} w={54} h={54} style={{ background: `radial-gradient(closest-side, ${relax.color}55, transparent 75%)` }} />
          )}

          {/* ---------- Pulse rings on the floor ---------- */}
          {zones.map((z) => {
            const ax = clamp(z.planPos[0] - 400, -310, 310);
            const az = clamp(z.planPos[1] - 260, -170, 170);
            return pulseRing(z.id, ax, az, colorFor(z.id), opacityFor(z.id) * (selectedZoneId === z.id ? 1 : 0.55));
          })}
          {/* Selection ring */}
          {zones.filter((z) => z.id === selectedZoneId).map((z) => {
            const ax = clamp(z.planPos[0] - 400, -310, 310);
            const az = clamp(z.planPos[1] - 260, -170, 170);
            return (
              <Face key={`selring-${z.id}`} x={ax} y={1.2} z={az} w={84} h={84} rot="rotateX(90deg)" style={{ borderRadius: "50%", boxShadow: "inset 0 0 0 1.5px rgba(255,255,255,0.75)" }} />
            );
          })}
        </div>
      </div>

      {/* ---------- Zone badges (2D overlay projected from 3D anchors) ---------- */}
      <div className="r3d-badge-layer">
        {viewportW > 0 && zones.map((z) => {
          const active = isZoneActive(lighting[z.id]);
          const color = colorFor(z.id);
          const selected = selectedZoneId === z.id;
          const hovered = hoveredZoneId === z.id;
          const ax = clamp(z.planPos[0] - 400, -310, 310);
          const az = clamp(z.planPos[1] - 260, -170, 170);
          const ay = BADGE_Y[z.id] ?? -90;
          const [sx, sy] = project3DToScreen(ax, ay, az, view, scale, viewportW);
          return (
            <div
              key={`badge3d-${z.id}`}
              className="r3d-badge-pos"
              style={{ left: sx, top: sy, zIndex: selected ? 30 : hovered ? 25 : 20 }}
            >
              <button
                type="button"
                onPointerDown={(event) => event.stopPropagation()}
                onClick={() => onZoneClick(z.id)}
                onMouseEnter={() => setHoveredZoneId(z.id)}
                onMouseLeave={() => setHoveredZoneId(null)}
                className={`r3d-badge ${active ? "is-on" : ""} ${selected ? "is-selected" : ""}`}
                style={{ borderColor: active || selected ? color : "#7f8f96", "--badge-color": color } as CSSProperties}
                aria-pressed={active}
                aria-label={`Зона ${z.number}: ${z.name}. Нажмите, чтобы включить или выключить подсветку`}
                title={z.name}
              >
                <span className="r3d-badge-number" style={{ background: active || selected ? color : "#5f7079" }}>{z.number}</span>
                {(selected || hovered) && <span className="r3d-badge-label">{z.badgeLabel}</span>}
              </button>
            </div>
          );
        })}
      </div>

      {/* Vignette */}
      <div className="r3d-vignette" aria-hidden="true" />

      {/* Drag hint */}
      <div className="r3d-hint" aria-hidden="true">
        <RotateCcw size={11} /> Тяните — вращение<span className="r3d-hint-wheel"> · колесо — масштаб</span>
      </div>

      {/* View controls */}
      <div className="r3d-viewctl">
        <button type="button" aria-label="Приблизить" title="Приблизить" onClick={() => setView((v) => ({ ...v, zoom: clamp(v.zoom * 1.18, 0.55, 1.7) }))}><Plus size={13} /></button>
        <button type="button" aria-label="Отдалить" title="Отдалить" onClick={() => setView((v) => ({ ...v, zoom: clamp(v.zoom / 1.18, 0.55, 1.7) }))}><Minus size={13} /></button>
        <button type="button" aria-label="Сбросить вид" title="Сбросить вид" onClick={() => setView(DEFAULT_VIEW)}><RotateCcw size={13} /></button>
      </div>
    </div>
  );
}
