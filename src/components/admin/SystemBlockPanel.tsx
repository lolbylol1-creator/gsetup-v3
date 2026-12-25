import { useState, type FormEvent } from "react";
import { Eye, EyeOff, ImagePlus, Save } from "lucide-react";
import { actions, compressImage, useDB } from "../../store";
import {
  normalizeSystemBlock,
  type RoomLighting,
  type SystemBlockSettings,
  type SystemZoneConfig,
  type SystemZoneId,
} from "../../data/systemExperience";
import SystemRoomVisual from "../SystemRoomVisual";

export default function SystemBlockPanel() {
  const db = useDB();
  const [draft, setDraft] = useState<SystemBlockSettings>(() =>
    normalizeSystemBlock(db.systemBlock)
  );
  const [busyUpload, setBusyUpload] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [calibrationZoneId, setCalibrationZoneId] = useState<SystemZoneId>("gaming");
  const previewLighting = Object.fromEntries(draft.zones.map((zone) => [
    zone.id,
    { enabled: true, color: zone.defaultColor, brightness: zone.defaultBrightness },
  ])) as RoomLighting;

  const update = <K extends keyof SystemBlockSettings>(key: K, val: SystemBlockSettings[K]) => {
    setDraft((prev) => ({ ...prev, [key]: val }));
    setSaved(false);
  };

  const updateZone = (index: number, patch: Partial<SystemZoneConfig>) => {
    setDraft((prev) => {
      const nextZones = [...prev.zones];
      nextZones[index] = { ...nextZones[index], ...patch };
      return { ...prev, zones: nextZones };
    });
    setSaved(false);
  };

  const uploadRoomImage = async (file: File | undefined) => {
    if (!file) return;
    setBusyUpload(true);
    try {
      const src = await compressImage(file, 1920, 0.85);
      update("roomImage", src);
    } catch {
      setError("Не удалось сжать и загрузить изображение");
    } finally {
      setBusyUpload(false);
    }
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      actions.saveSystemBlock(draft);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не удалось сохранить настройки");
    }
  };

  const handleReset = () => {
    if (confirm("Сбросить блок «Всё работает как одна система» к исходным настройкам?")) {
      actions.resetSystemBlock();
      setDraft(normalizeSystemBlock(undefined));
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    }
  };

  return (
    <form onSubmit={handleSave} className="max-w-4xl space-y-7 pb-20">
      {/* Top Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
        <div>
          <h1 className="font-display text-2xl font-black uppercase">
            Блок «Всё работает как одна система»
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Управление интерактивным постером, 3D-схемой комнаты, 7 зонами подсветки, сценариями и текстами.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleReset}
            className="rounded-lg border border-line px-4 py-2 text-xs text-zinc-400 hover:border-white/30 hover:text-white"
          >
            Сбросить к исходным
          </button>
          <button type="submit" className="btn-neon flex items-center gap-2 rounded-lg px-5 py-2 text-xs">
            <Save size={14} /> {saved ? "Сохранено!" : "Сохранить"}
          </button>
        </div>
      </div>

      {error && <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-300">{error}</div>}

      {/* SECTION 1: Titles & Description */}
      <div className="card space-y-4 p-5">
        <h2 className="font-display text-base font-extrabold uppercase text-white">
          1. Заголовки и тексты блока
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs text-zinc-400">Плашка / слоган (верхний бейдж)</span>
            <input
              type="text"
              className="input text-xs"
              value={draft.badge}
              onChange={(e) => update("badge", e.target.value)}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs text-zinc-400">Главный заголовок</span>
            <input
              type="text"
              className="input text-xs"
              value={draft.title}
              onChange={(e) => update("title", e.target.value)}
            />
          </label>
          <label className="block sm:col-span-2">
            <span className="mb-1 block text-xs text-zinc-400">Подзаголовок</span>
            <input
              type="text"
              className="input text-xs"
              value={draft.subtitle}
              onChange={(e) => update("subtitle", e.target.value)}
            />
          </label>
          <label className="block sm:col-span-2">
            <span className="mb-1 block text-xs text-zinc-400">Описание концепции</span>
            <textarea
              className="input min-h-20 text-xs"
              value={draft.description}
              onChange={(e) => update("description", e.target.value)}
            />
          </label>
        </div>
      </div>

      {/* SECTION 2: Room Image */}
      <div className="card space-y-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-extrabold uppercase text-white">
            2. Изображение комнаты
          </h2>
          <span className="text-[11px] text-zinc-500">Основа для световых слоев</span>
        </div>

        <div className="grid gap-4 sm:grid-cols-[1fr_200px]">
          <label className="block">
            <span className="mb-1 block text-xs text-zinc-400">Путь к чистому изображению комнаты</span>
            <input
              type="text"
              className="input text-xs"
              value={draft.roomImage}
              onChange={(e) => update("roomImage", e.target.value)}
            />
          </label>
        </div>

        <div className="flex items-center gap-3">
          <label className="btn-outline flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs">
            <ImagePlus size={14} />
            {busyUpload ? "Загрузка…" : "Загрузить фото с компьютера"}
            <input
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => uploadRoomImage(e.target.files?.[0])}
            />
          </label>
          <span className="text-[11px] text-zinc-500">Пропорции фотографии считываются автоматически, изображение не обрезается при подгонке интерактивного слоя.</span>
        </div>
      </div>

      {/* Coordinate calibration uses the exact same component and image aspect as the public block. */}
      <div className="card space-y-3 p-5">
        <div>
          <h2 className="font-display text-base font-extrabold uppercase text-white">Предпросмотр и привязка зон</h2>
          <p className="mt-1 text-xs leading-relaxed text-zinc-500">
            Зажмите плашку зоны и перетащите её к нужному месту на фотографии. Световую точку перетаскивайте отдельно. Изменения здесь пока не сохраняются на сайт — используйте общую кнопку «Сохранить изменения».
          </p>
        </div>
        <p className="text-[10px] leading-relaxed text-amber-200/80">
          Для интерактивного изображения лучше использовать чистый рендер комнаты без напечатанных номеров и подписей: поверх него сайт рисует свои маркеры. Изображение-инфографика с уже встроенным текстом будет выглядеть статичной картинкой с дополнительными интерактивными метками.
        </p>
        {draft.zones.length > 0 && <SystemRoomVisual
          zones={draft.zones}
          lighting={previewLighting}
          selectedZoneId={draft.zones.find((zone) => zone.id === calibrationZoneId)?.id || draft.zones[0].id}
          onZoneClick={setCalibrationZoneId}
          onReset={() => setCalibrationZoneId("gaming")}
          calibrationMode
          onBadgePositionChange={(id, pos) => {
            const index = draft.zones.findIndex((zone) => zone.id === id);
            if (index >= 0) updateZone(index, { planPos: pos });
          }}
          onTargetPositionChange={(id, pos) => {
            const index = draft.zones.findIndex((zone) => zone.id === id);
            if (index >= 0) updateZone(index, { planPos: pos });
          }}
        />}
        <p className="text-[10px] text-zinc-600">Предпросмотр использует план помещения и цвета игрового сценария.</p>
      </div>

      {/* SECTION 3: 7 Light Zones */}
      <div className="card space-y-4 p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-extrabold uppercase text-white">
              3. Управление 7 зонами подсветки
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Названия зон, оборудование, длина и цвет свечения
            </p>
          </div>
          <span className="rounded-full bg-neon/15 px-3 py-1 font-display text-xs font-black text-neon">
            7 зон
          </span>
        </div>

        <div className="space-y-3">
          {draft.zones.map((zone, idx) => (
            <div
              key={zone.id}
              className={`rounded-xl border p-4 transition-all ${
                zone.hidden ? "border-line bg-black/20 opacity-50" : "border-line bg-black/40"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/60 pb-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className="grid h-6 w-6 place-items-center rounded-full font-display text-xs font-black text-black"
                    style={{ backgroundColor: zone.defaultColor }}
                  >
                    {zone.number}
                  </span>
                  <span className="font-display text-sm font-bold text-white">
                    {zone.name}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1.5 text-xs text-zinc-400">
                    <span>Цвет:</span>
                    <input
                      type="color"
                      value={zone.defaultColor}
                      onChange={(e) => updateZone(idx, { defaultColor: e.target.value })}
                      className="h-6 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => updateZone(idx, { hidden: !zone.hidden })}
                    className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
                    title={zone.hidden ? "Показать зону" : "Скрыть зону"}
                  >
                    {zone.hidden ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <label className="block">
                  <span className="mb-1 block text-[10px] text-zinc-400">Название зоны</span>
                  <input
                    type="text"
                    className="input text-xs"
                    value={zone.name}
                    onChange={(e) => updateZone(idx, { name: e.target.value })}
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[10px] text-zinc-400">Оборудование</span>
                  <input
                    type="text"
                    className="input text-xs"
                    value={zone.equipmentName}
                    onChange={(e) => updateZone(idx, { equipmentName: e.target.value })}
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[10px] text-zinc-400">Длина / спецификация</span>
                  <input
                    type="text"
                    className="input text-xs"
                    value={zone.length || ""}
                    onChange={(e) => updateZone(idx, { length: e.target.value })}
                  />
                </label>
                <label className="block sm:col-span-3">
                  <span className="mb-1 block text-[10px] text-zinc-400">Назначение / описание подсветки</span>
                  <input
                    type="text"
                    className="input text-xs"
                    value={zone.equipmentDesc}
                    onChange={(e) => updateZone(idx, { equipmentDesc: e.target.value })}
                  />
                </label>
                <details className="rounded-lg border border-white/5 bg-black/20 p-3 sm:col-span-3">
                  <summary className="cursor-pointer text-[10px] font-semibold uppercase tracking-wider text-zinc-400">Точная настройка выносок и световых контуров</summary>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <CoordinateField label="Положение плашки: X (0–1000)" value={zone.badgePos[0]} max={1000} onChange={(x) => updateZone(idx, { badgePos: [x, zone.badgePos[1]] })} />
                    <CoordinateField label="Положение плашки: Y (0–620)" value={zone.badgePos[1]} max={620} onChange={(y) => updateZone(idx, { badgePos: [zone.badgePos[0], y] })} />
                    <CoordinateField label="Точка соединения: X (0–1000)" value={zone.targetPos[0]} max={1000} onChange={(x) => updateZone(idx, { targetPos: [x, zone.targetPos[1]] })} />
                    <CoordinateField label="Точка соединения: Y (0–620)" value={zone.targetPos[1]} max={620} onChange={(y) => updateZone(idx, { targetPos: [zone.targetPos[0], y] })} />
                    <label className="block sm:col-span-2">
                      <span className="mb-1 block text-[10px] text-zinc-500">SVG-контур свечения (путь 1000 × 620, по слоям)</span>
                      <textarea className="input min-h-16 font-mono text-[10px]" value={zone.lightPath} onChange={(e) => updateZone(idx, { lightPath: e.target.value })} />
                    </label>
                    <label className="block sm:col-span-2">
                      <span className="mb-1 block text-[10px] text-zinc-500">Полигон цветовой заливки (x,y через пробел)</span>
                      <input className="input font-mono text-[10px]" value={zone.ambientPolygon} onChange={(e) => updateZone(idx, { ambientPolygon: e.target.value })} />
                    </label>
                  </div>
                </details>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 4: Scenarios */}
      <div className="card space-y-4 p-5">
        <h2 className="font-display text-base font-extrabold uppercase text-white">
          4. Сценарии освещения (6 готовых пресетов)
        </h2>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {draft.scenes.map((sc, sIdx) => (
            <div key={sc.id} className="rounded-xl border border-line bg-black/40 p-3.5 space-y-2">
              <span className="font-display text-xs font-bold text-neon uppercase">
                {sc.name}
              </span>
              <label className="block">
                <span className="mb-0.5 block text-[10px] text-zinc-500">Название</span>
                <input
                  type="text"
                  className="input text-xs"
                  value={sc.name}
                  onChange={(e) => {
                    const nextScenes = [...draft.scenes];
                    nextScenes[sIdx] = { ...sc, name: e.target.value };
                    update("scenes", nextScenes);
                  }}
                />
              </label>
              <label className="block">
                <span className="mb-0.5 block text-[10px] text-zinc-500">Подсказка</span>
                <input
                  type="text"
                  className="input text-xs"
                  value={sc.hint}
                  onChange={(e) => {
                    const nextScenes = [...draft.scenes];
                    nextScenes[sIdx] = { ...sc, hint: e.target.value };
                    update("scenes", nextScenes);
                  }}
                />
              </label>
              <label className="block">
                <span className="mb-0.5 block text-[10px] text-zinc-500">Команда для Алисы</span>
                <input
                  type="text"
                  className="input text-xs"
                  value={sc.command}
                  onChange={(e) => {
                    const nextScenes = [...draft.scenes];
                    nextScenes[sIdx] = { ...sc, command: e.target.value };
                    update("scenes", nextScenes);
                  }}
                />
              </label>
            </div>
          ))}
        </div>
      </div>

      {/* Sticky Save Bar */}
      <div className="sticky bottom-4 z-30 flex items-center justify-between gap-4 rounded-xl border border-neon/50 bg-[#07110c]/95 px-5 py-3.5 shadow-[0_0_40px_rgba(145,239,77,0.25)] backdrop-blur">
        <span className="text-xs text-zinc-300">
          {saved ? <b className="text-neon">✓ Изменения успешно сохранены!</b> : "Не забудьте сохранить изменения"}
        </span>
        <button type="submit" className="btn-neon flex items-center gap-2 rounded-lg px-6 py-2.5 text-xs">
          <Save size={15} /> Сохранить изменения
        </button>
      </div>
    </form>
  );
}

function CoordinateField({ label, value, max, onChange }: {
  label: string;
  value: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10px] text-zinc-500">{label}</span>
      <input
        type="number"
        min="0"
        max={max}
        value={value}
        onChange={(event) => {
          const next = Number(event.target.value);
          if (Number.isFinite(next)) onChange(Math.max(0, Math.min(max, Math.round(next))));
        }}
        className="input font-mono text-xs"
      />
    </label>
  );
}

