export const HOME_BLOCK_DEFINITIONS = [
  { id: "hero", title: "Первый экран", hint: "Главное фото, заголовок и инфографика. Всегда первым.", locked: true },
  { id: "solutions", title: "Наши решения", hint: "Карточки услуг и переход к зонам подсветки", locked: false },
  { id: "system", title: "Всё работает как одна система", hint: "Схема комнаты и преимущества", locked: false },
  { id: "design", title: "Проектирование", hint: "Дизайнер и примеры проектной документации", locked: false },
  { id: "projects", title: "Наши проекты", hint: "Галерея проектов на главной", locked: false },
  { id: "process", title: "Как мы работаем", hint: "Этапы создания сетапа", locked: false },
  { id: "mount", title: "Монтаж оборудования", hint: "Краткий прайс и переход к калькулятору", locked: false },
  { id: "contacts", title: "Контакты", hint: "Консультация и способы связи", locked: false },
  { id: "brands", title: "Карусель брендов", hint: "Бренды игрового оборудования", locked: false },
  { id: "catalog", title: "Каталог оборудования", hint: "Витрина категорий и переход в каталог", locked: false },
] as const;

export type HomeBlockId = (typeof HOME_BLOCK_DEFINITIONS)[number]["id"];

export interface HomeBlock {
  id: HomeBlockId;
  order: number;
  hidden: boolean;
}

export const SEED_HOME_BLOCKS: HomeBlock[] = HOME_BLOCK_DEFINITIONS.map((block, index) => ({ id: block.id, order: index + 1, hidden: false }));

// Complete partially saved layouts without changing the user's existing order.
export function normalizeHomeBlocks(value: unknown): HomeBlock[] {
  const allowed = new Set<string>(HOME_BLOCK_DEFINITIONS.map((block) => block.id));
  const seen = new Set<string>();
  const saved = (Array.isArray(value) ? value : SEED_HOME_BLOCKS)
    .filter((block: unknown): block is HomeBlock => {
      if (!block || typeof block !== "object") return false;
      const item = block as Partial<HomeBlock>;
      if (!item.id || !allowed.has(item.id) || seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    })
    .map((block, index) => ({ id: block.id, order: Number.isFinite(block.order) ? block.order : index + 1, hidden: block.hidden === true }))
    .sort((a, b) => a.order - b.order);
  const merged = [...saved, ...SEED_HOME_BLOCKS.filter((block) => !seen.has(block.id))];
  return [
    { id: "hero" as const, order: 1, hidden: false },
    ...merged.filter((block) => block.id !== "hero").map((block, index) => ({ ...block, order: index + 2 })),
  ];
}