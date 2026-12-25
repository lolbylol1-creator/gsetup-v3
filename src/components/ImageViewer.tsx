import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Maximize, Minimize, X, ZoomIn, ZoomOut } from "lucide-react";
import { useLocation } from "react-router-dom";
import { cn } from "../utils/cn";
import { isSafeMediaUrl } from "../utils/url";

export interface GalleryImage {
  src: string;
  alt: string;
}

interface ViewerState {
  images: GalleryImage[];
  index: number;
}

const ImageViewerContext = createContext<{
  openGallery: (images: readonly GalleryImage[], index?: number) => void;
} | null>(null);

export function useImageViewer() {
  const context = useContext(ImageViewerContext);
  if (!context) throw new Error("ImageViewerProvider is missing");
  return context;
}

export function ImageViewerProvider({ children }: { children: ReactNode }) {
  const [viewer, setViewer] = useState<ViewerState | null>(null);
  const location = useLocation();

  useEffect(() => setViewer(null), [location.key]);

  const openGallery = useCallback((images: readonly GalleryImage[], index = 0) => {
    const available = images.filter((image) => image.src);
    if (!available.length) return;
    setViewer({ images: available, index: Math.max(0, Math.min(index, available.length - 1)) });
  }, []);
  const close = useCallback(() => setViewer(null), []);
  const move = useCallback((direction: number) => {
    setViewer((current) => current && ({
      ...current,
      index: (current.index + direction + current.images.length) % current.images.length,
    }));
  }, []);

  return (
    <ImageViewerContext.Provider value={{ openGallery }}>
      {children}
      {viewer && createPortal(<ImageViewer viewer={viewer} onClose={close} onMove={move} />, document.body)}
    </ImageViewerContext.Provider>
  );
}

interface ZoomableImageProps {
  src: string;
  alt: string;
  className?: string;
  imageClassName?: string;
  imageStyle?: CSSProperties;
  gallery?: readonly GalleryImage[];
  index?: number;
  loading?: "eager" | "lazy";
  showHint?: boolean;
}

export function ZoomableImage({
  src,
  alt,
  className = "",
  imageClassName = "h-full w-full object-cover",
  imageStyle,
  gallery,
  index = 0,
  loading = "lazy",
  showHint = true,
}: ZoomableImageProps) {
  const { openGallery } = useImageViewer();
  return (
    <button
      type="button"
      onClick={() => openGallery(gallery || [{ src, alt }], index)}
      className={cn("zoomable-image relative block cursor-zoom-in text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neon", className)}
      aria-label={`Открыть на весь экран: ${alt}`}
      title="Смотреть на весь экран"
    >
      <img src={src} alt={alt} loading={loading} decoding="async" style={imageStyle} className={imageClassName} />
      {showHint && (
        <span className="image-zoom-hint pointer-events-none absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-black/65 text-white" aria-hidden="true">
          <Maximize size={13} />
        </span>
      )}
    </button>
  );
}

function ImageViewer({ viewer, onClose, onMove }: {
  viewer: ViewerState;
  onClose: () => void;
  onMove: (direction: number) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [error, setError] = useState(false);
  const [notice, setNotice] = useState("");
  const image = viewer.images[viewer.index];
  const hasGallery = viewer.images.length > 1;

  useEffect(() => {
    const dialog = dialogRef.current!;
    const screen = screenRef.current;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // The native modal makes the page inert and traps keyboard focus.
    dialog.showModal();
    closeRef.current?.focus();
    return () => {
      if (screen && document.fullscreenElement === screen) void document.exitFullscreen().catch(() => undefined);
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
      if (previouslyFocused?.isConnected) previouslyFocused.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    setZoomed(false);
    setError(false);
    setNotice("");
  }, [image.src]);

  useEffect(() => {
    const handleFullscreen = () => setFullscreen(document.fullscreenElement === screenRef.current);
    document.addEventListener("fullscreenchange", handleFullscreen);
    return () => document.removeEventListener("fullscreenchange", handleFullscreen);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await screenRef.current?.requestFullscreen();
    } catch {
      setNotice("Браузер не разрешил полноэкранный режим. Изображение уже открыто на всю область окна.");
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="image-viewer"
      aria-label="Просмотр изображений"
      aria-describedby="image-viewer-caption"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft" && hasGallery) { event.preventDefault(); onMove(-1); }
        if (event.key === "ArrowRight" && hasGallery) { event.preventDefault(); onMove(1); }
      }}
    >
      <div ref={screenRef} className="flex h-full w-full flex-col bg-[#040608]">
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-white/10 px-4 py-3 sm:px-6">
          <span className="text-xs text-zinc-400">{hasGallery ? `${viewer.index + 1} / ${viewer.images.length}` : "Просмотр изображения"}</span>
          <div className="flex items-center gap-2">
            {!error && (
              <button type="button" onClick={() => setZoomed(!zoomed)} className="viewer-control" aria-label={zoomed ? "Уменьшить изображение" : "Увеличить изображение"} title={zoomed ? "Уменьшить" : "Увеличить"}>
                {zoomed ? <ZoomOut size={20} /> : <ZoomIn size={20} />}
              </button>
            )}
            {document.fullscreenEnabled && (
              <button type="button" onClick={toggleFullscreen} className="viewer-control" aria-label={fullscreen ? "Выйти из полноэкранного режима" : "На весь экран"} title="Полноэкранный режим">
                {fullscreen ? <Minimize size={20} /> : <Maximize size={20} />}
              </button>
            )}
            <button ref={closeRef} type="button" onClick={onClose} className="viewer-control" aria-label="Закрыть просмотр" title="Закрыть (Esc)"><X size={23} /></button>
          </div>
        </div>

        <div className="relative min-h-0 flex-1">
          <div
            className={`h-full w-full overflow-auto ${zoomed ? "p-4 sm:p-10" : "flex items-center justify-center p-3 sm:p-10"}`}
            onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
            onTouchStart={(event) => {
              const touch = event.touches[0];
              if (touch) touchStart.current = { x: touch.clientX, y: touch.clientY };
            }}
            onTouchEnd={(event) => {
              const touch = event.changedTouches[0];
              const start = touchStart.current;
              touchStart.current = null;
              if (!touch || !start || zoomed || !hasGallery) return;
              const dx = touch.clientX - start.x;
              const dy = touch.clientY - start.y;
              if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) onMove(dx > 0 ? -1 : 1);
            }}
          >
            {error ? (
              <div className="max-w-sm text-center">
                <p className="text-zinc-300">Не удалось загрузить изображение.</p>
                <p className="mt-2 text-sm text-zinc-500">Проверьте соединение или откройте исходный файл.</p>
                {isSafeMediaUrl(image.src) && (
                  <a href={image.src} target="_blank" rel="noreferrer" className="mt-4 inline-block text-sm text-neon underline">Открыть исходное изображение</a>
                )}
              </div>
            ) : (
              <img
                key={image.src}
                src={image.src}
                alt={image.alt}
                onError={() => setError(true)}
                onClick={() => setZoomed(!zoomed)}
                className={zoomed ? "mx-auto block h-auto w-[160%] max-w-none cursor-zoom-out" : "viewer-image block max-h-full max-w-full cursor-zoom-in object-contain"}
              />
            )}
          </div>
          {hasGallery && (
            <>
              <button type="button" onClick={() => onMove(-1)} className="viewer-control absolute left-2 top-1/2 -translate-y-1/2 bg-black/70 sm:left-5" aria-label="Предыдущее изображение" title="Предыдущее (стрелка влево)"><ChevronLeft size={27} /></button>
              <button type="button" onClick={() => onMove(1)} className="viewer-control absolute right-2 top-1/2 -translate-y-1/2 bg-black/70 sm:right-5" aria-label="Следующее изображение" title="Следующее (стрелка вправо)"><ChevronRight size={27} /></button>
            </>
          )}
        </div>

        <div className="shrink-0 border-t border-white/10 px-4 py-3 text-center sm:px-6">
          <p id="image-viewer-caption" aria-live="polite" className="text-sm text-zinc-200">{image.alt}</p>
          {notice && <p role="status" className="mt-1 text-xs text-zinc-400">{notice}</p>}
          <p className="mt-1 hidden text-[11px] text-zinc-500 sm:block">{hasGallery ? "Стрелки: листать. " : ""}Нажмите на изображение для увеличения. Esc: закрыть.</p>
        </div>
      </div>
    </dialog>
  );
}