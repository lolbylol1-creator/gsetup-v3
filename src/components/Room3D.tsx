import { memo, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { Minus, Plus, RotateCcw } from "lucide-react";
import { isZoneActive, type RoomLighting, type SystemZoneConfig, type SystemZoneId } from "../data/systemExperience";

interface Room3DProps {
  zones: SystemZoneConfig[];
  lighting: RoomLighting;
  selectedZoneId: SystemZoneId;
  onZoneClick: (id: SystemZoneId) => void;
  calibrationMode?: boolean;
  onZonePositionChange?: (id: SystemZoneId, pos: [number, number]) => void;
  /** false → сцена вне вьюпорта: display:none, нулевой рендер-бюджет. */
  active?: boolean;
}

/*
 * Interactive CSS-3D room ("dollhouse" view) — layout mirrors the isometric
 * render /images/system-iso.jpg:
 *   back wall (z = -200): server rack, slat panel + LED art, wall TV over a
 *   media console, freestanding LED light columns (TV zone), corner plant;
 *   right wall (x = +340): desk with dual monitors + PC + gaming chair under
 *   wall shelves with books/figures, hex LED panel, posters, credenza;
 *   centre: rug, coffee table, sofa facing the TV, planter console.
 * Coordinate system: X right (±340), Z toward viewer (±200), Y up = negative
 * CSS Y. Floor plane Y=0, ceiling Y=-220. Zone anchors use planPos
 * (mapping: X = planPos.x - 400, Z = planPos.y - 260) — the same numbers the
 * admin calibration edits.
 *
 * Производительность: всё содержимое сцены вынесено в <SceneContent />,
 * обёрнутый в memo — он зависит только от зон/света/выбранной зоны и НЕ
 * перерисовывается при вращении камеры. Затенения стен ("dollhouse fades"),
 * меняющиеся каждый кадр, идут через CSS-переменные --fb/--ff/--fl/--fr на
 * корне .r3d-scene, поэтому в memo-поддереве нет ни одного значения,
 * зависящего от угла камеры. Камера (transform + переменные + позиции плашек)
 * применяется императивно в applyView — взаимодействие не вызывает ни одного
 * ре-рендера React.
 */

const ROOM_W = 680;
const ROOM_D = 400;
const WALL_H = 220;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/*
 * Затенение материалов: сплошные заливки выглядели картонно-плоско, поэтому
 * каждая грань Box получает вертикальный градиент (сверху светлее, снизу
 * темнее) и тонкий кант. Градиенты (экраны, pcFront и т.п.) проходят
 * без изменений — это чистый CSS, ни одного нового DOM-узла на грань.
 */
const HEX_RE = /^#[0-9a-fA-F]{6}$/;
function shiftHex(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => clamp(Math.round(v + 255 * amt), 0, 255);
  return `rgb(${ch((n >> 16) & 255)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
}
const mat = (c: string) =>
  HEX_RE.test(c)
    ? `linear-gradient(180deg, ${shiftHex(c, 0.07)} 0%, ${c} 45%, ${shiftHex(c, -0.16)} 100%)`
    : c;
const matTop = (c: string) => (HEX_RE.test(c) ? shiftHex(c, 0.06) : c);
const matSide = (c: string) =>
  HEX_RE.test(c)
    ? `linear-gradient(180deg, ${shiftHex(c, 0.03)} 0%, ${c} 45%, ${shiftHex(c, -0.2)} 100%)`
    : c;
const EDGE_LIGHT = "inset 0 1px 0 rgba(255,255,255,0.08), inset 0 -1px 0 rgba(0,0,0,0.28)";

const DEFAULT_VIEW = { rx: -62, rz: -26, zoom: 1 };
const RX_MIN = -88;
const RX_MAX = -22;

// Badge anchor height (negative CSS Y) per zone id; X/Z come from zone.planPos.
const BADGE_Y: Record<string, number> = {
  gaming: -152,
  cabinets: -158,
  ceiling: -208,
  "tv-area": -62,
  television: -186,
  floor: -28,
  relax: -182,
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
      <Face x={x} y={-(y + h)} z={z} w={w} h={d} rot="rotateX(90deg)" style={{ background: matTop(top), ...r }} />
      <Face x={x} y={yc} z={z + d / 2} w={w} h={h} style={{ background: mat(front), boxShadow: EDGE_LIGHT, ...r }} />
      <Face x={x} y={yc} z={z - d / 2} w={w} h={h} rot="rotateY(180deg)" style={{ background: mat(back ?? side), boxShadow: EDGE_LIGHT, ...r }} />
      <Face x={x - w / 2} y={yc} z={z} w={d} h={h} rot="rotateY(-90deg)" style={{ background: matSide(left ?? side), boxShadow: EDGE_LIGHT, ...r }} />
      <Face x={x + w / 2} y={yc} z={z} w={d} h={h} rot="rotateY(90deg)" style={{ background: matSide(right ?? side), boxShadow: EDGE_LIGHT, ...r }} />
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
  // rotateY (room spin around its vertical axis, 0..360)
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

// Deterministic palette for books and collectible figures.
const BOOK_COLORS = ["#6e4434", "#31506b", "#3d6049", "#5d4a72", "#7a5a33", "#27394a", "#5a3540", "#35595e"];
const FIGURE_COLORS = ["#A668FF", "#50D6FF", "#FFB049", "#FF5A8C", "#91EF4D", "#5999FF"];

// ----- pure style helpers of the scene (не зависят от состояния компонента) -----
const screenBg = (c: string, active: boolean) =>
  active
    ? `linear-gradient(150deg, ${c}59 0%, ${c}18 45%, transparent 70%), linear-gradient(#101f2a, #0a131b)`
    : "linear-gradient(#101f2a, #0a131b)";
const tvScreen = (c: string, active: boolean) =>
  `${active ? `radial-gradient(65% 85% at 32% 32%, ${c}4d, transparent 62%), radial-gradient(55% 65% at 72% 62%, ${c}2e, transparent 66%), ` : ""}radial-gradient(48% 58% at 34% 34%, rgba(88,110,220,0.5), transparent 70%), radial-gradient(42% 52% at 70% 60%, rgba(140,84,220,0.4), transparent 72%), linear-gradient(160deg, #0e1a3a 0%, #081026 55%, #04081a 100%)`;
const pcFront = (c: string, active: boolean) =>
  active
    ? `linear-gradient(180deg, ${c}66 0%, ${c}22 40%, #0b141c 70%), linear-gradient(90deg, #101820, #0a1218)`
    : "linear-gradient(90deg, #101820, #0a1218)";
const ledDots =
  "radial-gradient(circle at 50% 50%, #59D6FF 1.2px, transparent 2.4px), radial-gradient(circle at 50% 50%, #2E7FD6 1px, transparent 2px)";
const candleFlame = "radial-gradient(closest-side, #FFE9B8 0%, #FFB04A 45%, #FF8A2A66 70%, transparent 85%)";
const stripShadow = (color: string, selected: boolean) =>
  `0 0 ${selected ? 16 : 10}px ${color}, 0 0 ${selected ? 42 : 30}px ${color}99`;

interface SceneContentProps {
  zones: SystemZoneConfig[];
  lighting: RoomLighting;
  selectedZoneId: SystemZoneId;
}

/*
 * Статичное содержимое комнаты. Перерисовывается только при смене зон, света
 * или выбранной зоны; вращение камеры и скролл страницы его не трогают.
 * Затенения стен приходят CSS-переменными: --fb (back), --ff (front),
 * --fl (left), --fr (right) — ставятся на .r3d-scene родителем.
 */
const SceneContent = memo(function SceneContent({ zones, lighting, selectedZoneId }: SceneContentProps) {
  const opacityFor = (id: SystemZoneId) => {
    const light = lighting[id];
    if (!isZoneActive(light)) return 0;
    return clamp((light.brightness || 80) / 100, 0.25, 1);
  };
  const colorFor = (id: SystemZoneId) => lighting[id]?.color || zones.find((zone) => zone.id === id)?.defaultColor || "#91EF4D";

  const zone = (id: SystemZoneId) => ({ op: opacityFor(id), color: colorFor(id) });
  const gaming = zone("gaming");
  const ceiling = zone("ceiling");
  const tvArea = zone("tv-area");
  const television = zone("television");
  const floorZone = zone("floor");
  const relax = zone("relax");
  const gamingActive = gaming.op > 0;
  const tvAreaActive = tvArea.op > 0;
  const televisionActive = television.op > 0;
  const relaxActive = relax.op > 0;
  // Плаш торшера светится только пока зона 7 включена; при выключении гаснет в тёмный корпус.
  const lampShadeColor = relaxActive ? relax.color : "#1e2d37";

  const booksRowZ = (cz: number, y: number, x: number, count: number, seed: number) =>
    Array.from({ length: count }).map((_, i) => {
      const bh = 14 + ((seed + i * 5) % 7);
      return (
        <Box
          key={`bkz-${cz}-${seed}-${i}`}
          x={x}
          z={cz - count * 3.4 + i * 6.8}
          w={13}
          d={5.8}
          y={y}
          h={bh}
          top="#12191d"
          front={BOOK_COLORS[(seed + i) % BOOK_COLORS.length]}
          side={BOOK_COLORS[(seed + i) % BOOK_COLORS.length]}
          back={BOOK_COLORS[(seed + i) % BOOK_COLORS.length]}
          left="#0e1519"
          right="#0e1519"
        />
      );
    });

  const figure = (key: string, x: number, z: number, y: number, h: number, color: number, w = 9, d = 9) => (
    <Box
      key={key}
      x={x}
      z={z}
      w={w}
      d={d}
      y={y}
      h={h}
      top={FIGURE_COLORS[color % FIGURE_COLORS.length]}
      front={FIGURE_COLORS[color % FIGURE_COLORS.length]}
      side="#141c22"
      back="#141c22"
      left="#141c22"
      right="#141c22"
      radius={2}
    />
  );

  const pulseRing = (id: SystemZoneId, ax: number, az: number, color: string, op: number, size = 66) =>
    op > 0 && (
      <Face key={`pulse-${id}`} x={ax} y={0.8} z={az} w={size} h={size} rot="rotateX(90deg)" style={{ opacity: op }}>
        <span className="r3d-pulse" style={{ borderColor: color }} />
      </Face>
    );

  return (
    <>
          {/* ---------- Floor: тёмный паркет как на референсе ---------- */}
          <Face
            x={0}
            y={0}
            z={0}
            w={ROOM_W}
            h={ROOM_D}
            rot="rotateX(90deg)"
            style={{
              background:
                "linear-gradient(105deg, #2b2017 0%, #221a12 40%, #181209 74%, #1c140c 100%)",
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
                "repeating-linear-gradient(0deg, rgba(0,0,0,0.38) 0 1.4px, transparent 1.4px 52px), repeating-linear-gradient(90deg, rgba(0,0,0,0.2) 0 1px, transparent 1px 118px), repeating-linear-gradient(94deg, rgba(255,255,255,0.03) 0 2px, transparent 2px 9px), radial-gradient(120% 90% at 42% 30%, rgba(255,255,255,0.05), transparent 60%)",
            }}
          />

          {/* ---------- BACK WALL: server rack (far left) ---------- */}
          <Box x={-290} z={-176} w={50} d={30} h={150} top="#141d23" front="#0e151b" side="#0a1015" />
          <Face
            x={-290}
            y={-82}
            z={-160.7}
            w={42}
            h={118}
            style={{
              backgroundImage: ledDots,
              backgroundSize: "10px 12px, 10px 12px",
              backgroundPosition: "0 0, 5px 6px",
              opacity: 0.8,
              boxShadow: "0 0 14px rgba(89,214,255,0.35)",
            }}
          />
          {/* Plant next to the rack */}
          <Box x={-245} z={-176} w={18} d={18} h={14} top="#1c3324" front="#14281b" side="#0f1f15" radius={3} />
          <Box x={-245} z={-176} w={28} d={28} y={14} h={24} top="#1e4029" front="#173523" side="#122a1b" radius={11} />
          {[{ x: -254, z: -172, rz: -22, hh: 22 }, { x: -237, z: -180, rz: 20, hh: 19 }, { x: -244, z: -165, rz: 6, hh: 16 }].map((l, i) => (
            <Face key={`leafr-${i}`} x={l.x} y={-28 - l.hh / 2} z={l.z} w={6} h={l.hh} rot={`rotateZ(${l.rz}deg)`} style={{ background: "linear-gradient(#3a7a4c, #1a3a24)", borderRadius: 4 }} />
          ))}

          {/* LED hex art on the slat panel */}
          {[
            { x: -180, y: -104, s: 30 },
            { x: -163, y: -122, s: 24 },
            { x: -167, y: -88, s: 18 },
          ].map((d, i) => (
            <Face
              key={`hexart-${i}`}
              x={d.x}
              y={d.y}
              z={-198.1}
              w={d.s}
              h={d.s}
              rot="rotateZ(45deg)"
              style={{
                background: `linear-gradient(140deg, ${tvArea.color}dd, ${tvArea.color}77)`,
                borderRadius: 5,
                opacity: Math.max(tvArea.op, 0.22),
                boxShadow: `0 0 ${12 + i * 4}px ${tvArea.color}88`,
              }}
            />
          ))}

          {/* ---------- BACK WALL: TV with backlight ---------- */}
          {/* TV backlight outline (Zone 5) */}
          <Face
            x={-25}
            y={-118}
            z={-198.2}
            w={214}
            h={128}
            style={{
              border: `2.5px solid ${television.color}`,
              borderRadius: 8,
              opacity: television.op,
              boxShadow: televisionActive ? `0 0 22px ${television.color}aa, inset 0 0 18px ${television.color}55` : undefined,
            }}
          />
          {/* Screen */}
          <Face x={-25} y={-118} z={-197.8} w={200} h={112} style={{ background: tvScreen(television.color, televisionActive), opacity: television.op || 1, borderRadius: 3 }} />
          {/* Тонкий чёрный bezel вокруг экрана ТВ */}
          <Face x={-25} y={-118} z={-197.95} w={207} h={119} style={{ background: "#05080c", borderRadius: 4 }} />
          {/* Media console under the TV */}
          <Box x={-25} z={-177} w={240} d={30} h={34} top="#22302a" front="#18241f" side="#121c17" />
          <Box x={-25} z={-185} w={130} d={10} y={34} h={9} top="#101a15" front="#0c1310" side="#0a100d" radius={3} />
          {/* Швы ящиков комода */}
          <Face x={-25} y={-12} z={-161.6} w={226} h={1.1} style={{ background: "rgba(0,0,0,0.5)" }} />
          <Face x={-25} y={-23} z={-161.6} w={226} h={1.1} style={{ background: "rgba(0,0,0,0.5)" }} />
          {/* Светодиодная линия саундбара */}
          <Face x={-25} y={-38.4} z={-179.6} w={124} h={1.3} style={{ background: television.color, opacity: television.op * 0.8 }} />
          {/* Ambilight комода (кнопка 4 «ТВ-зона»): лента по нижней кромке фасада */}
          <Face
            x={-25}
            y={-1.9}
            z={-161.3}
            w={234}
            h={3.2}
            style={{ background: tvArea.color, opacity: tvArea.op, boxShadow: stripShadow(tvArea.color, selectedZoneId === "tv-area") }}
          />
          {/* Отблеск ленты на полу перед комодом */}
          <Face
            x={-25}
            y={-1.3}
            z={-146}
            w={250}
            h={34}
            rot="rotateX(90deg)"
            style={{ background: `radial-gradient(closest-side, ${tvArea.color}40, ${tvArea.color}14 55%, transparent 82%)`, opacity: tvAreaActive ? tvArea.op * 0.55 : 0 }}
          />
          {/* Ореол подсветки комода на стене за ним */}
          <Face
            x={-25}
            y={-19}
            z={-198.4}
            w={252}
            h={42}
            style={{ background: `radial-gradient(closest-side, ${tvArea.color}30, transparent 85%)`, opacity: tvArea.op }}
          />
          {/* Plants + candle on the console */}
          <Box x={-108} z={-180} w={12} d={12} y={34} h={9} top="#1c3324" front="#14281b" side="#0f1f15" radius={2} />
          <Box x={-108} z={-180} w={16} d={16} y={43} h={14} top="#1e4029" front="#173523" side="#122a1b" radius={7} />
          <Box x={62} z={-180} w={12} d={12} y={34} h={9} top="#1c3324" front="#14281b" side="#0f1f15" radius={2} />
          <Box x={62} z={-180} w={16} d={16} y={43} h={14} top="#1e4029" front="#173523" side="#122a1b" radius={7} />
          <Box x={30} z={-181} w={7} d={7} y={34} h={11} top="#d8cfc0" front="#c4b8a6" side="#a99d8a" radius={1} />
          <Face x={30} y={-49} z={-181} w={9} h={9} style={{ background: candleFlame, opacity: 0.95 }} />

          {/* ---------- BACK WALL: световые колонны ТВ-зоны (кнопка 4,
               на месте убранного шкафа; в зоне заявлены «Световые колонки») ---------- */}
          {[
            { x: 104, h: 96 },
            { x: 122, h: 68 },
            { x: 140, h: 46 },
          ].map((col, i) => [
            <Box key={`tvcol-body-${i}`} x={col.x} z={-181} w={4.6} d={5} h={col.h} top="#0f181e" front="#0b1218" side="#0a1015" />,
            <Face
              key={`tvcol-glow-${i}`}
              x={col.x}
              y={-(col.h / 2 + 1)}
              z={-178.2}
              w={3.2}
              h={col.h - 2.5}
              style={{ background: tvArea.color, opacity: tvArea.op, boxShadow: stripShadow(tvArea.color, selectedZoneId === "tv-area") }}
            />,
          ])}
          {/* Ореол колонн на стене */}
          <Face x={122} y={-50} z={-198.4} w={100} h={96} style={{ background: `radial-gradient(closest-side, ${tvArea.color}30, transparent 85%)`, opacity: tvArea.op }} />
          {/* Отблеск колонн на полу */}
          <Face
            x={122}
            y={-1.3}
            z={-166}
            w={100}
            h={26}
            rot="rotateX(90deg)"
            style={{ background: `radial-gradient(closest-side, ${tvArea.color}38, transparent 80%)`, opacity: tvAreaActive ? tvArea.op * 0.5 : 0 }}
          />

          {/* Tall plant in the back corner */}
          <Box x={300} z={-176} w={22} d={22} h={16} top="#1c3324" front="#14281b" side="#0f1f15" radius={3} />
          <Box x={300} z={-176} w={36} d={36} y={16} h={38} top="#1e4029" front="#173523" side="#122a1b" radius={14} />
          {[{ x: 288, z: -170, rz: -26, hh: 30 }, { x: 312, z: -182, rz: 24, hh: 26 }, { x: 296, z: -160, rz: 10, hh: 22 }, { x: 304, z: -192, rz: -12, hh: 24 }].map((l, i) => (
            <Face key={`leafc-${i}`} x={l.x} y={-30 - l.hh / 2} z={l.z} w={7} h={l.hh} rot={`rotateZ(${l.rz}deg)`} style={{ background: "linear-gradient(#3a7a4c, #1a3a24)", borderRadius: 4 }} />
          ))}

          {/* Hanging plant near the corner (from the ceiling): pot */}
          <Box x={312} z={-182} w={16} d={16} y={192} h={12} top="#243240" front="#1a2630" side="#141e26" radius={7} />

          {/* ---------- RIGHT WALL: shelves with books and figures (Zone 2) ---------- */}
          {[96, 126, 156].map((sy) => (
            <Box key={`rshelf-${sy}`} x={322} z={-110} w={20} d={125} y={sy} h={5} top="#1b2a33" front="#142027" side="#0f181e" />
          ))}
          {booksRowZ(-140, 101, 318, 7, 1)}
          {booksRowZ(-96, 101, 318, 5, 4)}
          {figure("fig-6", 318, -68, 101, 15, 5, 9, 9)}
          {figure("fig-7", 318, -124, 131, 12, 2, 8, 8)}
          {booksRowZ(-104, 131, 318, 6, 0)}
          {booksRowZ(-132, 161, 318, 6, 3)}
          <Box x={318} z={-78} w={10} d={10} y={161} h={6} top="#1c3324" front="#14281b" side="#0f1f15" radius={2} />
          <Box x={318} z={-78} w={14} d={14} y={167} h={11} top="#1e4029" front="#173523" side="#122a1b" radius={6} />
          {/* Second shelf group (front part of the right wall) */}
          {[108, 138].map((sy) => (
            <Box key={`rshelf2-${sy}`} x={322} z={42} w={20} d={62} y={sy} h={5} top="#1b2a33" front="#142027" side="#0f181e" />
          ))}
          {booksRowZ(26, 113, 318, 5, 5)}
          {figure("fig-8", 318, 54, 113, 14, 1, 9, 9)}
          {booksRowZ(30, 143, 318, 4, 6)}
          <Box x={318} z={56} w={9} d={9} y={143} h={6} top="#1c3324" front="#14281b" side="#0f1f15" radius={2} />

          {/* Credenza with a plant */}
          <Box x={302} z={112} w={30} d={74} h={54} top="#22302a" front="#18241f" side="#121c17" />
          <Box x={302} z={112} w={13} d={13} y={54} h={9} top="#1c3324" front="#14281b" side="#0f1f15" radius={2} />
          <Box x={302} z={112} w={18} d={18} y={63} h={15} top="#1e4029" front="#173523" side="#122a1b" radius={8} />

          {/* ---------- RIGHT WALL: desk, monitors, PC, chair (Zone 1) ---------- */}
          <Box x={278} z={-100} w={62} d={160} h={74} top="#2a3a44" front="#1c2a33" side="#142028" />
          {/* Неоновая кромка столешницы по левому торцу (зона «Игровой стол») */}
          <Face
            x={246.7}
            y={-70.4}
            z={-99.9}
            w={161}
            h={3.2}
            rot="rotateY(-90deg)"
            style={{ background: gaming.color, opacity: gaming.op, boxShadow: stripShadow(gaming.color, selectedZoneId === "gaming") }}
          />
          {/* Мягкий отсвет ленты на фасаде стола */}
          <Face
            x={246.4}
            y={-57}
            z={-100}
            w={156}
            h={24}
            rot="rotateY(-90deg)"
            style={{ background: `linear-gradient(180deg, ${gaming.color}30, transparent 88%)`, opacity: gaming.op * 0.5 }}
          />
          {/* LED-лента по переднему торцу столешницы (кнопка 1 «Игровой стол») */}
          <Face
            x={278}
            y={-70.4}
            z={-19.4}
            w={62.6}
            h={3.2}
            style={{ background: gaming.color, opacity: gaming.op, boxShadow: stripShadow(gaming.color, selectedZoneId === "gaming") }}
          />
          {/* Мягкий отсвет ленты на переднем торце */}
          <Face
            x={278}
            y={-57}
            z={-19.2}
            w={62}
            h={24}
            style={{ background: `linear-gradient(180deg, ${gaming.color}30, transparent 88%)`, opacity: gaming.op * 0.5 }}
          />
          {/* Лента по правому торцу столешницы — замыкает периметр */}
          <Face
            x={309.3}
            y={-70.4}
            z={-99.9}
            w={161}
            h={3.2}
            rot="rotateY(-90deg)"
            style={{ background: gaming.color, opacity: gaming.op, boxShadow: stripShadow(gaming.color, selectedZoneId === "gaming") }}
          />
          {/* Лента по заднему торцу столешницы — замыкает периметр */}
          <Face
            x={278}
            y={-70.4}
            z={-180.4}
            w={62.6}
            h={3.2}
            rot="rotateY(180deg)"
            style={{ background: gaming.color, opacity: gaming.op, boxShadow: stripShadow(gaming.color, selectedZoneId === "gaming") }}
          />
          {/* PC tower: корпус отодвинут в дальний угол стола, монитор больше не перекрывает его */}
          <Box x={300} z={-164} w={18} d={24} y={74} h={46} top="#141d24" front="#0e151b" side="#0a1015" left={pcFront(gaming.color, gamingActive)} right="#0a1015" back="#0e151b" />
          {/* Стеклянная боковая панель корпуса */}
          <Face x={290.9} y={-97} z={-164} w={22} h={44} rot="rotateY(-90deg)" style={{ background: "rgba(140,185,255,0.05)", border: "1px solid rgba(255,255,255,0.13)", borderRadius: 2 }} />
          {/* Подсветка внутренностей: два RGB-вентилятора */}
          {[
            { z: -158, y: -105 },
            { z: -169.5, y: -105 },
          ].map((f, i) => (
            <Face
              key={`pcfan-${i}`}
              x={290.7}
              y={f.y}
              z={f.z}
              w={12}
              h={12}
              rot="rotateY(-90deg)"
              style={{
                background: `radial-gradient(closest-side, ${gaming.color}55 0%, ${gaming.color}1f 45%, transparent 68%)`,
                borderRadius: "50%",
                boxShadow: `inset 0 0 0 1.5px ${gaming.color}aa, 0 0 8px ${gaming.color}55`,
                opacity: gamingActive ? gaming.op : 0.25,
              }}
            />
          ))}
          {/* Свечение планки видеокарты */}
          <Face x={290.7} y={-86} z={-163} w={18} h={2.6} rot="rotateY(-90deg)" style={{ background: gaming.color, opacity: gaming.op, boxShadow: `0 0 10px ${gaming.color}88` }} />
          {/* Вертикальная RGB-стойка у передней кромки */}
          <Face x={290.7} y={-98} z={-153.6} w={2.6} h={34} rot="rotateY(-90deg)" style={{ background: `linear-gradient(180deg, ${gaming.color}, ${gaming.color}55)`, opacity: gaming.op, boxShadow: `0 0 9px ${gaming.color}77` }} />
          {gamingActive && (
            <Face x={288} y={-99} z={-164} w={34} h={52} style={{ background: `radial-gradient(closest-side, ${gaming.color}55, transparent 78%)`, opacity: gaming.op * 0.6 }} />
          )}
          {/* Monitor stands + panels */}
          {[-118, -62].map((mz) => (
            <Box key={`mstand-${mz}`} x={301} z={mz} w={8} d={10} h={14} y={74} top="#101a20" front="#0c1418" side="#0a1014" />
          ))}
          {[-118, -62].map((mz) => (
            <Box
              key={`mon-${mz}`}
              x={303}
              z={mz}
              w={7}
              d={52}
              y={88}
              h={36}
              top="#12232e"
              front="#0e1a24"
              side="#0e1a24"
              back="#0e1a24"
              left={screenBg(gaming.color, gamingActive)}
              right="#0e1a24"
            />
          ))}
          {/* Тонкий bezel вокруг экрана каждого монитора */}
          {[-118, -62].map((mz) => (
            <Face key={`mbez-${mz}`} x={299.3} y={-106} z={mz} w={50} h={34} rot="rotateY(-90deg)" style={{ border: "1.5px solid #1d2b36", borderRadius: 2 }} />
          ))}
          {/* Monitor glow toward the room */}
          {[-118, -62].map((mz) => (
            <Face
              key={`mglow-${mz}`}
              x={284}
              y={-106}
              z={mz}
              w={62}
              h={46}
              style={{ background: `radial-gradient(closest-side, ${gaming.color}66, ${gaming.color}22 55%, transparent 78%)`, opacity: gamingActive ? gaming.op * 0.55 : 0 }}
            />
          ))}
          {/* Monitor ambilight frame (Zone 1) — такая же рамка со свечением,
              как у ТВ, но в цвете игровой зоны (по умолчанию зелёная кнопка). */}
          <Face
            x={298.9}
            y={-106}
            z={-90}
            w={118}
            h={42}
            rot="rotateY(-90deg)"
            style={{
              border: `2.5px solid ${gaming.color}`,
              borderRadius: 5,
              opacity: gaming.op,
              boxShadow: gamingActive ? `0 0 20px ${gaming.color}aa, inset 0 0 16px ${gaming.color}55` : undefined,
            }}
          />
          {/* Keyboard + mousepad + mouse */}
          <Box x={288} z={-100} w={15} d={34} y={74} h={3} top="#141c22" front="#10171c" side="#0d1317" radius={2} />
          <Face x={288} y={74.35} z={-72} w={19} h={23} rot="rotateX(90deg)" style={{ background: "#0e161b" }} />
          <Box x={288} z={-72} w={10} d={12} y={74} h={4} top="#1a242b" front="#141d23" side="#10171c" radius={3} />
          {/* Desk underglow on the floor */}
          <Face x={278} y={-2.2} z={-100} w={80} h={175} rot="rotateX(90deg)" style={{ background: `radial-gradient(closest-side, ${gaming.color}40, transparent 80%)`, opacity: gamingActive ? gaming.op * 0.5 : 0 }} />
          {/* Gaming chair */}
          <Box x={228} z={-100} w={42} d={42} h={44} top="#2e3944" front="#232d38" side="#1a232c" />
          <Box x={212} z={-100} w={10} d={42} y={44} h={58} top="#2e3944" front="#232d38" side="#1a232c" />
          <Box x={212} z={-100} w={8} d={26} y={102} h={14} top="#37424e" front="#2b3641" side="#202a33" radius={4} />
          {/* Подлокотники кресла */}
          <Box x={209} z={-94} w={5} d={26} y={28} h={14} top="#1d2731" front="#161f28" side="#111820" radius={2} />
          <Box x={247} z={-94} w={5} d={26} y={28} h={14} top="#1d2731" front="#161f28" side="#111820" radius={2} />

          {/* ---------- CENTRE: rug, coffee table ---------- */}
          <Face
            x={-10}
            y={0.7}
            z={22}
            w={300}
            h={180}
            rot="rotateX(90deg)"
            style={{ background: "radial-gradient(65% 65% at 50% 45%, #2a3c47 0%, #1a2831 62%, #101c24 88%, transparent 100%)", borderRadius: 16, boxShadow: "inset 0 0 0 1.5px rgba(255,255,255,0.07), 0 0 0 1px rgba(0,0,0,0.35)" }}
          />
          <Box x={-35} z={8} w={110} d={58} h={34} top="#28414f" front="#1e3440" side="#182a34" />
          {/* Items on the coffee table */}
          <Box x={-58} z={8} w={26} d={18} y={34} h={8} top="#c9c2b4" front="#b5ad9e" side="#9e968a" radius={2} />
          <Box x={-32} z={8} w={14} d={10} y={34} h={5} top="#20262c" front="#181e24" side="#12171c" radius={3} />
          <Box x={-6} z={10} w={7} d={7} y={34} h={11} top="#d8cfc0" front="#c4b8a6" side="#a99d8a" radius={1} />
          <Face x={-6} y={-49} z={10} w={9} h={9} style={{ background: candleFlame, opacity: 0.95 }} />
          <Box x={22} z={4} w={11} d={11} y={34} h={7} top="#1c3324" front="#14281b" side="#0f1f15" radius={2} />
          <Box x={22} z={4} w={15} d={15} y={41} h={12} top="#1e4029" front="#173523" side="#122a1b" radius={7} />

          {/* ---------- SOFA facing the TV (Zone 6 underglow) ---------- */}
          <Box x={45} z={112} w={200} d={52} h={34} top="#37424e" front="#2b3641" side="#202a33" />
          <Box x={45} z={142} w={200} d={14} y={34} h={44} top="#37424e" front="#2b3641" side="#202a33" />
          <Box x={-62} z={115} w={12} d={48} h={48} top="#313c48" front="#263039" side="#1d262f" />
          <Box x={152} z={115} w={12} d={48} h={48} top="#313c48" front="#263039" side="#1d262f" />
          {[-10, 45, 100].map((cx) => (
            <Box key={`cushion-${cx}`} x={cx} z={108} w={52} d={36} y={34} h={12} top="#414e5b" front="#34404d" side="#28323e" radius={6} />
          ))}
          {/* Фиолетовый плед на правом сиденье (акцент как на референсе) */}
          <Box x={100} z={112} w={40} d={30} y={46} h={10} top="#5b3a6e" front="#4a2f5b" side="#3a2449" radius={5} />
          {/* Sofa underglow strip */}
          <Face x={45} y={-1.6} z={86.6} w={196} h={3} style={{ background: floorZone.color, opacity: floorZone.op * 0.9, boxShadow: stripShadow(floorZone.color, selectedZoneId === "floor") }} />

          {/* ---------- Planter console with plants and candles ---------- */}
          <Box x={-125} z={152} w={112} d={24} h={38} top="#22302a" front="#18241f" side="#121c17" />
          <Box x={-152} z={152} w={26} d={22} y={38} h={22} top="#1e4029" front="#173523" side="#122a1b" radius={9} />
          <Box x={-104} z={152} w={30} d={22} y={38} h={26} top="#1e4029" front="#173523" side="#122a1b" radius={10} />
          <Box x={-128} z={152} w={7} d={7} y={38} h={12} top="#d8cfc0" front="#c4b8a6" side="#a99d8a" radius={1} />
          <Face x={-128} y={-54} z={152} w={9} h={9} style={{ background: candleFlame, opacity: 0.95 }} />
          <Box x={-82} z={152} w={7} d={7} y={38} h={12} top="#d8cfc0" front="#c4b8a6" side="#a99d8a" radius={1} />
          <Face x={-82} y={-54} z={152} w={9} h={9} style={{ background: candleFlame, opacity: 0.95 }} />

          {/* ---------- Floor lamp (Zone 7) ---------- */}
          <Box x={172} z={152} w={6} d={6} h={142} top="#13202a" front="#0e1a22" side="#0b141b" />
          <Box x={172} z={152} w={24} d={24} y={142} h={20} top={lampShadeColor} front={lampShadeColor} side={lampShadeColor} back={lampShadeColor} left={lampShadeColor} right={lampShadeColor} radius={10} />

          {/* ---------- Zone 3: ceiling wash ---------- */}
          <Face x={0} y={-150} z={0} w={640} h={380} rot="rotateX(90deg)" style={{ background: `radial-gradient(closest-side, ${ceiling.color}26, ${ceiling.color}0f 55%, transparent 85%)`, opacity: ceiling.op }} />

          {/* ---------- Zone 7: relax floor lamp glow ---------- */}
          <Face x={172} y={0.9} z={152} w={130} h={130} rot="rotateX(90deg)" style={{ background: `radial-gradient(closest-side, ${relax.color}4d, ${relax.color}1a 55%, transparent 85%)`, opacity: relax.op }} />
          {relaxActive && (
            <Face x={172} y={-160} z={152} w={56} h={56} style={{ background: `radial-gradient(closest-side, ${relax.color}55, transparent 75%)` }} />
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
    </>
  );
});

export default function Room3D({
  zones,
  lighting,
  selectedZoneId,
  onZoneClick,
  calibrationMode = false,
  onZonePositionChange,
  active = true,
}: Room3DProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const [viewportW, setViewportW] = useState(0);
  const [hoveredZoneId, setHoveredZoneId] = useState<SystemZoneId | null>(null);
  const viewRef = useRef({ ...DEFAULT_VIEW });
  const scaleRef = useRef(1);
  const baseZoomRef = useRef(1);
  const viewportWRef = useRef(0);
  const zonesRef = useRef(zones);
  zonesRef.current = zones;
  // Позиции плашек зон двигаются напрямую через DOM (мимо React), поэтому
  // держим ссылки на их контейнеры.
  const badgeRefs = useRef(new Map<SystemZoneId, HTMLDivElement>());
  const dragRef = useRef<{ px: number; py: number; rx: number; rz: number } | null>(null);
  const badgeDragRef = useRef<{ zoneId: SystemZoneId; lastX: number; lastY: number } | null>(null);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchDistRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  // Fit the room into the viewport width.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const update = () => {
      baseZoomRef.current = clamp(el.clientWidth / 940, 0.4, 0.92);
      viewportWRef.current = el.clientWidth;
      setViewportW(el.clientWidth);
      applyView();
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Wheel zoom (non-passive so the page does not scroll).
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      viewRef.current = { ...viewRef.current, zoom: clamp(viewRef.current.zoom * Math.exp(-event.deltaY * 0.0012), 0.55, 1.7) };
      scheduleApply();
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  useEffect(() => () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); }, []);

  /*
   * Императивная камера: вращение/масштаб пишутся прямо в DOM (.r3d-scene и
   * позиции плашек) в обход React-состояния. Ни один кадр перетаскивания,
   * колесика или щипка не вызывает ре-рендер компонента — React перерисовывает
   * сцену только при смене зон/света/выбора. Раньше каждый кадр вращения гонял
   * reconciliation нескольких сотен 3D-слоёв через setState — это был главный
   * источник лагов при взаимодействии (особенно на телефонах).
   */
  const applyView = () => {
    const scene = sceneRef.current;
    if (!scene) return;
    const v = viewRef.current;
    const scale = v.zoom * baseZoomRef.current;
    scaleRef.current = scale;
    const rad = (v.rz * Math.PI) / 180;
    const sinR = Math.sin(rad);
    const cosR = Math.cos(rad);
    const fadeFor = (facing: number) => (facing <= 0.45 ? 1 : clamp(1 - (facing - 0.45) / 0.35, 0, 1));
    const st = scene.style;
    st.transform = `scale(${scale}) rotateX(${v.rx}deg) rotateY(${v.rz}deg)`;
    // Dollhouse fades: стены (и всё на них) растворяются при повороте камеры.
    st.setProperty("--fb", String(fadeFor(-cosR)));
    st.setProperty("--ff", String(fadeFor(cosR)));
    st.setProperty("--fl", String(fadeFor(sinR)));
    st.setProperty("--fr", String(fadeFor(-sinR)));
    // Плашки зон: проецируем 3D-якоря в экранные координаты и двигаем их
    // синхронно с камерой, без ре-рендера.
    const w = viewportWRef.current;
    if (w > 0) {
      badgeRefs.current.forEach((node, zoneId) => {
        const zone = zonesRef.current.find((zz) => zz.id === zoneId);
        if (!zone) return;
        const ax = clamp(zone.planPos[0] - 400, -330, 330);
        const az = clamp(zone.planPos[1] - 260, -190, 190);
        const ay = BADGE_Y[zoneId] ?? -90;
        const [sx, sy] = project3DToScreen(ax, ay, az, v, scale, w);
        node.style.left = `${sx}px`;
        node.style.top = `${sy}px`;
      });
    }
  };

  const scheduleApply = () => {
    if (rafRef.current !== null) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      applyView();
    });
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    rootRef.current?.classList.add("is-dragging");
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
        viewRef.current = { ...viewRef.current, zoom: clamp(viewRef.current.zoom * factor, 0.55, 1.7) };
        scheduleApply();
      }
      pinchDistRef.current = dist;
      return;
    }
    const drag = dragRef.current;
    if (!drag) return;
    const dx = event.clientX - drag.px;
    const dy = event.clientY - drag.py;
    // Inverted vertical axis: pull up → the model tilts up after the pointer.
    // Horizontal axis is unrestricted — full 360° spin.
    viewRef.current = { ...viewRef.current, rx: clamp(drag.rx - dy * 0.32, RX_MIN, RX_MAX), rz: drag.rz + dx * 0.32 };
    scheduleApply();
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(event.pointerId);
    if (pointersRef.current.size < 2) pinchDistRef.current = null;
    if (pointersRef.current.size === 0) {
      dragRef.current = null;
      rootRef.current?.classList.remove("is-dragging");
    }
  };

  // ----- Calibration: drag zone badges over the 3D scene -----
  const anchorFor = (zoneId: SystemZoneId): [number, number] => {
    const zone = zones.find((z) => z.id === zoneId);
    if (!zone) return [0, 0];
    return [clamp(zone.planPos[0] - 400, -330, 330), clamp(zone.planPos[1] - 260, -190, 190)];
  };

  const startBadgeDrag = (event: ReactPointerEvent<HTMLButtonElement>, zoneId: SystemZoneId) => {
    if (!calibrationMode) return;
    event.stopPropagation();
    event.preventDefault();
    badgeDragRef.current = { zoneId, lastX: event.clientX, lastY: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
    onZoneClick(zoneId);
  };

  const moveBadgeDrag = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = badgeDragRef.current;
    if (!drag || !onZonePositionChange) return;
    const dsx = event.clientX - drag.lastX;
    const dsy = event.clientY - drag.lastY;
    if (!dsx && !dsy) return;
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    const [ax, az] = anchorFor(drag.zoneId);
    const ay = BADGE_Y[drag.zoneId] ?? -90;
    const s = scaleRef.current;
    const p0 = project3DToScreen(ax, ay, az, viewRef.current, s, viewportWRef.current);
    const px = project3DToScreen(ax + 4, ay, az, viewRef.current, s, viewportWRef.current);
    const pz = project3DToScreen(ax, ay, az + 4, viewRef.current, s, viewportWRef.current);
    // Solve the 2x2 Jacobian so a screen-space drag maps to plan-space movement.
    const j11 = (px[0] - p0[0]) / 4;
    const j21 = (px[1] - p0[1]) / 4;
    const j12 = (pz[0] - p0[0]) / 4;
    const j22 = (pz[1] - p0[1]) / 4;
    const det = j11 * j22 - j12 * j21;
    if (Math.abs(det) < 1e-6) return;
    const dax = (dsx * j22 - dsy * j12) / det;
    const daz = (dsy * j11 - dsx * j21) / det;
    const nextAx = clamp(ax + dax, -330, 330);
    const nextAz = clamp(az + daz, -190, 190);
    onZonePositionChange(drag.zoneId, [Math.round(nextAx + 400), Math.round(nextAz + 260)]);
  };

  const endBadgeDrag = () => {
    badgeDragRef.current = null;
  };

  const scale = scaleRef.current;
  const total = zones.length;
  const litCount = zones.filter((zone) => isZoneActive(lighting[zone.id])).length;

  // Прозрачности и цвета для «внешних» граней — точные копии logicи opacityFor/
  // colorFor из memo-сцены (молчаливая правка здесь = рассинхрон с оригиналом).
  const tvColor = zoneColor(lighting, zones, "tv-area");
  const tvOp = zoneOpacity(lighting, "tv-area");
  const cabColor = zoneColor(lighting, zones, "cabinets");
  const cabOp = zoneOpacity(lighting, "cabinets");
  const ceilColor = zoneColor(lighting, zones, "ceiling");
  const ceilOp = zoneOpacity(lighting, "ceiling");
  const floorColor = zoneColor(lighting, zones, "floor");
  const floorOp = zoneOpacity(lighting, "floor");

  // Dollhouse fades теперь считает applyView и пишет CSS-переменными прямо в
  // DOM на каждом кадре вращения — React о них не знает.

  return (
    <div
      ref={rootRef}
      className="r3d-viewport absolute inset-0 cursor-grab select-none active:cursor-grabbing"
      style={{ touchAction: "none", display: active ? undefined : "none" }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      aria-label={`Интерактивная 3D-модель игровой комнаты. Зон освещения: ${total}, включено ${litCount}. Перетаскивайте для вращения на 360 градусов, колесо мыши или щипок для масштаба. Номера зон кликабельны.`}
    >
      <div className="r3d-perspective">
        {/* transform и --fb/--ff/--fl/--fr пишет applyView напрямую в DOM:
            стиль в JSX не задаём, чтобы React не трогал его на ре-рендерах. */}
        <div ref={sceneRef} className="r3d-scene">
          <SceneContent zones={zones} lighting={lighting} selectedZoneId={selectedZoneId} />

          {/* ---------- Walls (зависят от fade → вне memo) ---------- */}
          {/* Back wall */}
          <Face
            x={0}
            y={-WALL_H / 2}
            z={-ROOM_D / 2}
            w={ROOM_W}
            h={WALL_H}
            style={{ background: "linear-gradient(#1a1d22 0%, #14171b 70%, #101317 100%)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.05)", opacity: "var(--fb, 1)" }}
          />
          {/* Front wall (closes the room when viewed from behind) */}
          <Face
            x={0}
            y={-WALL_H / 2}
            z={ROOM_D / 2}
            w={ROOM_W}
            h={WALL_H}
            rot="rotateY(180deg)"
            style={{ background: "linear-gradient(#1a1d22 0%, #14171b 70%, #101317 100%)", opacity: "var(--ff, 1)" }}
          />
          {/* Door on the front wall */}
          <Face x={235} y={-54} z={ROOM_D / 2 - 1.5} w={92} h={106} rot="rotateY(180deg)" style={{ background: "linear-gradient(#151a1f, #10151a)", border: "1px solid #262d34", opacity: "var(--ff, 1)" }} />
          <Face x={272} y={-54} z={ROOM_D / 2 - 2.5} w={3} h={3} rot="rotateY(180deg)" style={{ background: "#3a4a52", borderRadius: "50%", opacity: "var(--ff, 1)" }} />
          {/* Left wall */}
          <Face
            x={-ROOM_W / 2}
            y={-WALL_H / 2}
            z={0}
            w={ROOM_D}
            h={WALL_H}
            rot="rotateY(90deg)"
            style={{ background: "linear-gradient(#181b20 0%, #13161a 75%, #0f1215 100%)", opacity: "var(--fl, 1)" }}
          />
          {/* Right wall */}
          <Face
            x={ROOM_W / 2}
            y={-WALL_H / 2}
            z={0}
            w={ROOM_D}
            h={WALL_H}
            rot="rotateY(-90deg)"
            style={{ background: "linear-gradient(#181b20 0%, #13161a 75%, #0f1215 100%)", opacity: "var(--fr, 1)" }}
          />
          {/* Baseboards */}
          <Face x={0} y={-5} z={-ROOM_D / 2 + 2} w={ROOM_W - 4} h={9} style={{ background: "#171b20", opacity: "var(--fb, 1)" }} />
          <Face x={0} y={-5} z={ROOM_D / 2 - 2} w={ROOM_W - 4} h={9} rot="rotateY(180deg)" style={{ background: "#171b20", opacity: "var(--ff, 1)" }} />
          <Face x={-ROOM_W / 2 + 2} y={-5} z={0} w={ROOM_D - 4} h={9} rot="rotateY(90deg)" style={{ background: "#171b20", opacity: "var(--fl, 1)" }} />
          <Face x={ROOM_W / 2 - 2} y={-5} z={0} w={ROOM_D - 4} h={9} rot="rotateY(-90deg)" style={{ background: "#171b20", opacity: "var(--fr, 1)" }} />

          {/* Wall brand on the back wall */}
          <Face x={-215} y={-190} z={-198} w={320} h={50} style={{ display: "grid", placeItems: "center", opacity: "var(--fb, 1)" }}>
            <span className="r3d-wall-brand">GSETUP</span>
          </Face>

          {/* Slat panel behind the LED hex art */}
          <Face
            x={-172}
            y={-108}
            z={-198.6}
            w={140}
            h={156}
            style={{
              background: "repeating-linear-gradient(90deg, #3d2f22 0 6px, #241b13 6px 14px)",
              opacity: "var(--fb, 1)",
            }}
          />

          {/* Ambient wall wash (Zone 4) */}
          <Face
            x={-25}
            y={-120}
            z={-198.8}
            w={330}
            h={210}
            style={{ background: `radial-gradient(closest-side, ${tvColor}30, ${tvColor}12 55%, transparent 85%)`, opacity: `calc(${tvOp} * var(--fb, 1))` }}
          />

          {/* Hanging plant leaves */}
          <Face x={308} y={-176} z={-181} w={8} h={36} style={{ background: "linear-gradient(#2d5a38, #173523)", borderRadius: 5, opacity: "var(--fb, 1)" }} />
          <Face x={317} y={-170} z={-179} w={7} h={26} style={{ background: "linear-gradient(#356a44, #1a3a24)", borderRadius: 5, opacity: "var(--fb, 1)" }} />

          {/* Right wall: LED strips under the shelves (Zone 2) */}
          {[99, 129, 159].map((ly) => (
            <Face
              key={`rled-${ly}`}
              x={311.6}
              y={-ly}
              z={-110}
              w={125}
              h={2.4}
              rot="rotateY(-90deg)"
              style={{ background: cabColor, opacity: `calc(${cabOp} * var(--fr, 1))`, boxShadow: stripShadow(cabColor, selectedZoneId === "cabinets") }}
            />
          ))}
          {/* Wall wash behind the shelves */}
          <Face
            x={338.4}
            y={-120}
            z={-95}
            w={250}
            h={150}
            rot="rotateY(-90deg)"
            style={{ background: `radial-gradient(closest-side, ${cabColor}2a, transparent 82%)`, opacity: `calc(${cabOp} * var(--fr, 1))` }}
          />
          {/* LED strips of the second shelf group */}
          {[111, 141].map((ly) => (
            <Face
              key={`rled2-${ly}`}
              x={311.6}
              y={-ly}
              z={42}
              w={62}
              h={2.4}
              rot="rotateY(-90deg)"
              style={{ background: cabColor, opacity: `calc(${cabOp} * var(--fr, 1))`, boxShadow: stripShadow(cabColor, selectedZoneId === "cabinets") }}
            />
          ))}
          {/* Hex LED panel on the right wall */}
          {[
            { z: 88, y: -104, s: 24 },
            { z: 104, y: -118, s: 20 },
            { z: 100, y: -92, s: 15 },
          ].map((d, i) => (
            <Face
              key={`hexpanel-${i}`}
              x={337.6}
              y={d.y}
              z={d.z}
              w={d.s}
              h={d.s}
              rot="rotateY(-90deg) rotateZ(45deg)"
              style={{
                background: `linear-gradient(140deg, ${cabColor}dd, ${cabColor}77)`,
                borderRadius: 4,
                opacity: `max(calc(${cabOp} * var(--fr, 1)), 0.18)`,
                boxShadow: `0 0 ${10 + i * 4}px ${cabColor}77`,
              }}
            />
          ))}
          {/* Posters below the hex panel */}
          <Face
            x={338.6}
            y={-70}
            z={92}
            w={26}
            h={36}
            rot="rotateY(-90deg)"
            style={{ background: "linear-gradient(150deg, #3a2a5a 0%, #1a2a4a 60%, #0a1420 100%)", border: "2px solid #232f38", opacity: "var(--fr, 1)" }}
          />
          <Face
            x={338.6}
            y={-68}
            z={126}
            w={22}
            h={30}
            rot="rotateY(-90deg)"
            style={{ background: "linear-gradient(150deg, #5a2a3a 0%, #2a1a3a 60%, #0a1420 100%)", border: "2px solid #232f38", opacity: "var(--fr, 1)" }}
          />

          {/* ---------- Zone 3: ceiling perimeter ---------- */}
          <Face x={0} y={-216} z={-197} w={672} h={4} style={{ background: ceilColor, boxShadow: stripShadow(ceilColor, selectedZoneId === "ceiling"), opacity: `calc(${ceilOp} * var(--fb, 1))` }} />
          <Face x={0} y={-216} z={197} w={672} h={4} style={{ background: ceilColor, boxShadow: stripShadow(ceilColor, selectedZoneId === "ceiling"), opacity: `calc(${ceilOp} * var(--ff, 1))` }} />
          <Face x={-335} y={-216} z={0} w={392} h={4} rot="rotateY(90deg)" style={{ background: ceilColor, boxShadow: stripShadow(ceilColor, selectedZoneId === "ceiling"), opacity: `calc(${ceilOp} * var(--fl, 1))` }} />
          <Face x={335} y={-216} z={0} w={392} h={4} rot="rotateY(-90deg)" style={{ background: ceilColor, boxShadow: stripShadow(ceilColor, selectedZoneId === "ceiling"), opacity: `calc(${ceilOp} * var(--fr, 1))` }} />

          {/* ---------- Zone 6: floor skirting (в оригинале floorZone.op * 0.9 * fade) ---------- */}
          <Face x={0} y={-2} z={-195} w={668} h={3} style={{ background: floorColor, boxShadow: stripShadow(floorColor, selectedZoneId === "floor"), opacity: `calc(${floorOp * 0.9} * var(--fb, 1))` }} />
          <Face x={0} y={-2} z={195} w={668} h={3} style={{ background: floorColor, boxShadow: stripShadow(floorColor, selectedZoneId === "floor"), opacity: `calc(${floorOp * 0.9} * var(--ff, 1))` }} />
          <Face x={-335} y={-2} z={0} w={388} h={3} rot="rotateY(90deg)" style={{ background: floorColor, boxShadow: stripShadow(floorColor, selectedZoneId === "floor"), opacity: `calc(${floorOp * 0.9} * var(--fl, 1))` }} />
          <Face x={335} y={-2} z={0} w={388} h={3} rot="rotateY(-90deg)" style={{ background: floorColor, boxShadow: stripShadow(floorColor, selectedZoneId === "floor"), opacity: `calc(${floorOp * 0.9} * var(--fr, 1))` }} />
        </div>
      </div>

      {/* ---------- Zone badges (2D overlay projected from 3D anchors) ---------- */}
      <div className="r3d-badge-layer">
        {viewportW > 0 && zones.map((z) => {
          const activeZone = isZoneActive(lighting[z.id]);
          const color = lighting[z.id]?.color || zones.find((zone) => zone.id === z.id)?.defaultColor || "#91EF4D";
          const selected = selectedZoneId === z.id;
          const hovered = hoveredZoneId === z.id;
          const ax = clamp(z.planPos[0] - 400, -330, 330);
          const az = clamp(z.planPos[1] - 260, -190, 190);
          const ay = BADGE_Y[z.id] ?? -90;
          const [sx, sy] = project3DToScreen(ax, ay, az, viewRef.current, scale, viewportW);
          return (
            <div
              key={`badge3d-${z.id}`}
              ref={(node) => {
                if (node) badgeRefs.current.set(z.id, node);
                else badgeRefs.current.delete(z.id);
              }}
              className="r3d-badge-pos"
              style={{ left: sx, top: sy, zIndex: selected ? 30 : hovered ? 25 : 20 }}
            >
              <button
                type="button"
                onPointerDown={(event) => (calibrationMode ? startBadgeDrag(event, z.id) : event.stopPropagation())}
                onPointerMove={calibrationMode ? moveBadgeDrag : undefined}
                onPointerUp={calibrationMode ? endBadgeDrag : undefined}
                onPointerCancel={calibrationMode ? endBadgeDrag : undefined}
                onClick={() => onZoneClick(z.id)}
                onMouseEnter={() => setHoveredZoneId(z.id)}
                onMouseLeave={() => setHoveredZoneId(null)}
                className={`r3d-badge ${activeZone ? "is-on" : ""} ${selected && activeZone ? "is-selected" : ""} ${calibrationMode ? "is-calibration" : ""}`}
                style={{ borderColor: activeZone ? color : "#7f8f96", "--badge-color": color, cursor: calibrationMode ? "move" : undefined } as CSSProperties}
                aria-pressed={activeZone}
                aria-label={calibrationMode ? `Перетащите кнопку зоны ${z.number}: ${z.name}` : `Зона ${z.number}: ${z.name}. Нажмите, чтобы включить или выключить подсветку`}
                title={z.name}
              >
                <span className="r3d-badge-number" style={{ background: activeZone ? color : "#5f7079" }}>{z.number}</span>
                {(selected || hovered || calibrationMode) && <span className="r3d-badge-label">{z.badgeLabel}</span>}
              </button>
            </div>
          );
        })}
      </div>

      {/* Vignette */}
      <div className="r3d-vignette" aria-hidden="true" />

      {/* Drag hint */}
      {!calibrationMode && (
        <div className="r3d-hint" aria-hidden="true">
          <RotateCcw size={11} /> Вращение 360°<span className="r3d-hint-wheel"> · колесо — масштаб</span>
        </div>
      )}

      {/* View controls */}
      {/* stopPropagation: иначе onPointerDown вьюпорта ставит setPointerCapture
          на корень, click после capture уходит в корень и кнопки +/−/сброс
          не срабатывают в десктопных браузерах. */}
      <div className="r3d-viewctl" onPointerDown={(event) => event.stopPropagation()}>
        <button type="button" aria-label="Приблизить" title="Приблизить" onClick={() => { viewRef.current = { ...viewRef.current, zoom: clamp(viewRef.current.zoom * 1.18, 0.55, 1.7) }; scheduleApply(); }}><Plus size={13} /></button>
        <button type="button" aria-label="Отдалить" title="Отдалить" onClick={() => { viewRef.current = { ...viewRef.current, zoom: clamp(viewRef.current.zoom / 1.18, 0.55, 1.7) }; scheduleApply(); }}><Minus size={13} /></button>
        <button type="button" aria-label="Сбросить вид" title="Сбросить вид" onClick={() => { viewRef.current = { ...DEFAULT_VIEW }; scheduleApply(); }}><RotateCcw size={13} /></button>
      </div>
    </div>
  );
}

// Локальные хелперы прозрачности/цвета для «внешних» (не memo) граней —
// точные копии логики opacityFor/colorFor memo-сцены.
function zoneOpacity(lighting: RoomLighting, id: SystemZoneId): number {
  const light = lighting[id];
  if (!isZoneActive(light)) return 0;
  return clamp((light.brightness || 80) / 100, 0.25, 1);
}
function zoneColor(lighting: RoomLighting, zones: SystemZoneConfig[], id: SystemZoneId): string {
  return lighting[id]?.color || zones.find((zone) => zone.id === id)?.defaultColor || "#91EF4D";
}
