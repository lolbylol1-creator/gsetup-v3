import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, X } from "lucide-react";
import { actions, selectionActions, useDB, useSelection } from "../store";
import { CONFIG } from "../config";
import LocationPicker from "./LocationPicker";
import { formatLocation, useSelectedLocation } from "../locationStore";

export default function RequestModal({ onClose, initialComment = "", requestKind = "general" }: {
  onClose: () => void;
  initialComment?: string;
  requestKind?: "general" | "mounting" | "design";
}) {
  const db = useDB();
  const sel = useSelection();
  const location = useSelectedLocation();
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [comment, setComment] = useState(initialComment);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [delivered, setDelivered] = useState(false);
  const [submittedLocation, setSubmittedLocation] = useState("");

  const items = sel.map((id) => db.products.find((p) => p.id === id)).filter(Boolean) as typeof db.products;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await actions.addLead({ name, contact, comment, ids: sel, location: { ...location }, requestKind });
      setDelivered(result.delivered);
      setSubmittedLocation(formatLocation(location));
      selectionActions.clear();
      setDone(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось сохранить заявку.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        className="card relative max-h-[92vh] w-full max-w-lg overflow-y-auto p-6 shadow-[0_0_60px_rgba(145,239,77,0.15)]"
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={onClose} className="absolute right-4 top-4 text-zinc-400 hover:text-white" aria-label="Закрыть">
          <X />
        </button>
        {done ? (
          <div className="py-8 text-center">
            <CheckCircle2 className="mx-auto text-neon" size={56} />
            <h3 className="font-display mt-4 text-2xl font-extrabold">{delivered ? "Заявка отправлена!" : "Заявка сохранена на устройстве"}</h3>
            {delivered ? (
              <p className="mt-2 text-sm text-zinc-400">Заявка передана на сервер для обработки. Мы свяжемся с вами в ближайшее время.</p>
            ) : (
              <>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-zinc-400">
                  Мы ещё не получили её автоматически. Чтобы менеджер увидел обращение сразу, продублируйте его в Telegram
                  или WhatsApp — так мы ответим быстрее.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                  <a href={CONFIG.telegram} target="_blank" rel="noreferrer" className="btn-neon rounded-lg px-5 py-3 text-xs">
                    Написать в Telegram
                  </a>
                  <a href={CONFIG.whatsapp} target="_blank" rel="noreferrer" className="btn-outline rounded-lg px-5 py-3 text-xs">
                    Написать в WhatsApp
                  </a>
                  <a href={CONFIG.phone} className="btn-outline rounded-lg px-5 py-3 text-xs">
                    Позвонить
                  </a>
                </div>
              </>
            )}
            <p className="mt-4 text-sm text-zinc-300">Город объекта: {submittedLocation}</p>
            <button onClick={onClose} className="btn-neon mt-6 rounded-lg px-6 py-3 text-xs">
              Закрыть
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <h3 className="font-display text-2xl font-extrabold uppercase">
              {requestKind === "design" ? "Заявка на проект" : requestKind === "mounting" ? "Заявка на монтаж" : items.length ? "Запросить подбор" : "Оставить заявку"}
            </h3>
            <p className="text-sm text-zinc-400">
              Расскажите о помещении — мы подберём оборудование и рассчитаем стоимость бесплатно.
            </p>
            {items.length > 0 && (
              <div className="rounded-xl border border-line bg-black/30 p-3">
                <div className="mb-2 text-[11px] uppercase tracking-wider text-zinc-500">Выбрано товаров: {items.length}</div>
                <ul className="space-y-1.5">
                  {items.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-2 text-sm">
                      <span>
                        {p.name} <span className="text-zinc-500">{p.sku}</span>
                      </span>
                      <button type="button" onClick={() => selectionActions.toggle(p.id)} className="text-zinc-500 hover:text-red-400">
                        <X size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <LocationPicker disabled={busy} />
            <input required className="input" placeholder="Ваше имя" value={name} onChange={(e) => setName(e.target.value)} />
            <input
              required
              className="input"
              placeholder="Телефон, Telegram или WhatsApp"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
            />
            <textarea
              className="input min-h-24"
              placeholder="Комната, площадь, пожелания…"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
            {error && <p role="alert" className="text-xs text-red-400">{error}</p>}
            <button disabled={busy} className="btn-neon w-full rounded-lg px-4 py-3.5 text-xs disabled:opacity-60">
              {items.length ? "Получить подборку под мою комнату" : "Отправить заявку"}
            </button>
            <p className="text-center text-[11px] leading-relaxed text-zinc-500">
              Нажимая кнопку, вы соглашаетесь на обработку персональных данных в соответствии с{" "}
              <Link to="/privacy" onClick={onClose} className="text-neon hover:underline">политикой конфиденциальности</Link>.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
