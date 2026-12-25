/** Разрешены только абсолютные http(s)-ссылки — защита от javascript:/data: в href. */
export function isSafeHttpUrl(value: string): boolean {
  const normalized = value.trim();
  if (!normalized) return false;
  try {
    const url = new URL(normalized);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

/** Ссылки для соцсетей/контактов в футере: http(s), tel:, mailto: или пустая строка. */
export function isSafeContactUrl(value: string): boolean {
  const normalized = value.trim();
  if (!normalized) return true;
  if (/^(tel:|mailto:)/i.test(normalized)) return !/[\s<>"']/.test(normalized);
  return isSafeHttpUrl(normalized);
}

/** Пути к изображениям: http(s), data:image, blob:, абсолютные и относительные пути. */
export function isSafeMediaUrl(value: string): boolean {
  const normalized = value.trim();
  if (!normalized) return false;
  if (/^(https?:\/\/|data:image\/|blob:)/i.test(normalized)) return true;
  if (normalized.startsWith("/") && !normalized.startsWith("//")) return true;
  return normalized.startsWith("./") || normalized.startsWith("../");
}
