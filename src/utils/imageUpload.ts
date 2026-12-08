export function prepareBrandImage(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    return Promise.reject(new Error("Выберите изображение JPG, PNG или WebP."));
  }
  if (file.size > 10 * 1024 * 1024) return Promise.reject(new Error("Размер изображения не должен превышать 10 МБ."));
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      try {
        const scale = Math.min(1, 800 / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Браузер не поддерживает обработку изображений.");
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        // WebP preserves transparency for logos without forcing a black JPEG background.
        resolve(canvas.toDataURL("image/webp", 0.88));
      } catch (reason) {
        reject(reason);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Не удалось прочитать изображение."));
    };
    image.src = url;
  });
}