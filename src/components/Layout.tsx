import { useEffect, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Calculator, MapPin, Menu, X } from "lucide-react";

const Youtube = ({ size = 22 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2C.5 9.1.5 12 .5 12s0 2.9.5 4.8a3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1c.5-1.9.5-4.8.5-4.8s0-2.9-.5-4.8ZM9.7 15.5v-7l6 3.5-6 3.5Z" />
  </svg>
);
const Instagram = ({ size = 22 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
  </svg>
);
const TelegramIcon = ({ size = 22 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M21.9 4.3 2.9 11.6c-1 .4-1 1.8.1 2.1l4.3 1.3 1.6 5.1c.3.8 1.3 1 1.9.4l2.4-2.3 4.3 3.2c.8.6 1.9.1 2.1-.8l3.2-15.2c.2-1-.8-1.7-1.9-1.1ZM9.6 14.4l-.3 3.4-1-3.4 8.2-6.7-6.9 6.7Z" />
  </svg>
);
const WhatsappIcon = ({ size = 22 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-1.7-.1-1-.3-2.4-1-3.7-2.2-1.4-1.4-2.3-3-2.5-3.6-.2-.5-.1-1 .2-1.4.2-.3.6-.7.8-.8.2-.2.4-.2.6-.2h.4c.2 0 .4 0 .5.4l.7 1.7c.1.2 0 .4-.1.6l-.4.5c-.1.2-.2.3 0 .6.2.4.7 1.1 1.3 1.7.7.7 1.4 1.1 1.8 1.3.2.1.4.1.6-.1l.7-.8c.2-.2.4-.2.6-.1l1.6.8c.3.2.4.3.4.5s0 .5-.1.8Z" />
  </svg>
);
const PhoneIcon = ({ size = 22 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M6.6 3h3.2l1.5 4-2 1.4a12 12 0 0 0 6.3 6.3l1.4-2 4 1.5v3.2a2 2 0 0 1-2.2 2A17.5 17.5 0 0 1 4.6 5.2 2 2 0 0 1 6.6 3Z" />
  </svg>
);
const VkIcon = ({ size = 22 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M13 17c-5 0-8-3.5-8.2-9.3h2.6c.1 4.2 2 6 3.4 6.4V7.7h2.5v3.8c1.4-.2 2.8-1.7 3.3-3.8h2.5a6.6 6.6 0 0 1-3 4.4 6.8 6.8 0 0 1 3.4 4.9h-2.7c-.4-1.6-1.8-2.9-3.5-3.1V17H13Z" />
  </svg>
);
import { useDB, useSelection } from "../store";
import { SEED_NAV } from "../data/siteContent";
import LocationPicker from "./LocationPicker";
import RequestModal from "./RequestModal";
import Logo from "./Logo";

export { Logo };

export function useNavItems() {
  const db = useDB();
  const list = db.nav && db.nav.length ? db.nav : SEED_NAV;
  const hiddenSections = new Set<string>(db.homeBlocks.filter((block) => block.hidden).map((block) => block.id));
  return [...list]
    .filter((n) => !n.hidden && n.label.trim() && n.target.trim())
    .filter((n) => n.kind !== "section" || !hiddenSections.has(n.target))
    .sort((a, b) => a.order - b.order);
}

export function useGoSection() {
  const nav = useNavigate();
  const loc = useLocation();
  return (id: string) => {
    const scroll = () => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    if (loc.pathname === "/") scroll();
    else {
      nav("/");
      setTimeout(scroll, 120);
    }
  };
}

export function Header({ onRequest }: { onRequest: () => void }) {
  const [open, setOpen] = useState(false);
  const go = useGoSection();
  const NAV = useNavItems();
  const loc = useLocation();
  // If the calculator page is already open, the router will not scroll again on its own.
  const openCalculator = () => {
    setOpen(false);
    if (loc.pathname === "/mounting") document.getElementById("calculator")?.scrollIntoView({ behavior: "smooth" });
  };
  // Сплошной фон вместо /90 + backdrop-blur-md: фиксированная шапка с blur
  // пересчитывается на каждом кадре скролла по всей странице и заметно
  // просаживает FPS на слабых устройствах. На тёмной теме разница незаметна.
  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-[#0a0f13]">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-4 py-3 md:px-6">
        <Logo />
        <nav className="hidden items-center gap-5 whitespace-nowrap text-[12px] font-medium text-zinc-200 xl:flex">
          {NAV.map((n) =>
            n.kind === "page" ? (
              <Link key={n.id} to={n.target} className="transition hover:text-neon">
                {n.label}
              </Link>
            ) : (
              <button key={n.id} onClick={() => go(n.target)} className="transition hover:text-neon">
                {n.label}
              </button>
            ),
          )}
        </nav>
        <div className="flex items-center gap-3">
          <LocationPicker variant="header" className="hidden lg:block" />
          <Link
            to="/mounting#calculator"
            onClick={openCalculator}
            className="hidden items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-zinc-200 transition hover:border-neon hover:text-neon sm:flex"
          >
            <Calculator size={15} className="text-neon" /> Калькулятор
          </Link>
          <button onClick={onRequest} className="btn-outline hidden rounded-lg px-4 py-2.5 text-[11px] md:block">
            Оставить заявку
          </button>
          <button className="xl:hidden" onClick={() => setOpen(!open)} aria-label="Меню">
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {open && (
        <div className="border-t border-white/5 bg-[#0c1216] px-4 py-4 xl:hidden">
          <div className="flex flex-col gap-3 text-sm">
            <LocationPicker />
            {NAV.map((n) =>
              n.kind === "page" ? (
                <Link key={n.id} to={n.target} onClick={() => setOpen(false)}>
                  {n.label}
                </Link>
              ) : (
                <button
                  key={n.id}
                  className="text-left"
                  onClick={() => {
                    setOpen(false);
                    go(n.target);
                  }}
                >
                  {n.label}
                </button>
              ),
            )}
            <Link to="/mounting#calculator" onClick={openCalculator} className="flex items-center gap-2 text-neon">
              <Calculator size={16} /> Калькулятор
            </Link>
            <button
              onClick={() => {
                setOpen(false);
                onRequest();
              }}
              className="btn-neon mt-2 rounded-lg px-4 py-3 text-xs"
            >
              Оставить заявку
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

const SOCIAL_ICONS: Record<string, React.ComponentType<{ size?: number }>> = {
  youtube: Youtube,
  vk: VkIcon,
  instagram: Instagram,
  telegram: TelegramIcon,
  whatsapp: WhatsappIcon,
  phone: PhoneIcon,
};

export function Footer() {
  const db = useDB();
  const go = useGoSection();
  const NAV = useNavItems();
  const f = db.footer;

  return (
    <footer className="border-t border-white/5 bg-[#040708]">
      <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-6 px-4 py-8 md:px-6 lg:flex-row lg:items-center">
        {f.logo && (
          <div>
            <Logo small />
          </div>
        )}
        {(f.navLinks || f.showAdminLink) && (
          <nav className="flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-zinc-300">
            {f.navLinks &&
              NAV.map((n) =>
                n.kind === "page" ? (
                  <Link key={n.id} to={n.target} className="hover:text-neon">
                    {n.label}
                  </Link>
                ) : (
                  <button key={n.id} onClick={() => go(n.target)} className="hover:text-neon">
                    {n.label}
                  </button>
                ),
              )}
            {f.showAdminLink && (
              <Link to="/admin" className="text-zinc-500 hover:text-neon">
                {f.adminLinkLabel}
              </Link>
            )}
            <Link to="/privacy" className="text-zinc-500 hover:text-neon">
              Политика конфиденциальности
            </Link>
          </nav>
        )}
        {f.showLocation && (
          <div className="flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-[11px] text-zinc-300 ring-1 ring-white/10">
            <MapPin size={22} className="shrink-0 text-neon" />
            <div className="min-w-max leading-relaxed">
              <span className="whitespace-nowrap">{f.location}</span>
              {f.locationSub && (
                <>
                  <br />
                  <span className="whitespace-nowrap text-zinc-500">{f.locationSub}</span>
                </>
              )}
            </div>
          </div>
        )}
        {f.showSocial && f.social.length > 0 && (
          <div className="flex items-center gap-4 text-zinc-300">
            {f.social.map((s) => {
              const Icon = SOCIAL_ICONS[s.icon];
              if (!Icon) return null;
              if (!s.url) {
                return (
                  <span key={s.id} className="text-zinc-500" title="Ссылка не указана">
                    <Icon />
                  </span>
                );
              }
              return (
                <a key={s.id} href={s.url} target="_blank" rel="noreferrer" aria-label={s.label || s.icon} className="hover:text-neon">
                  <Icon />
                </a>
              );
            })}
          </div>
        )}
        {f.showScript && f.scriptLines.length > 0 && (
          <div className="shrink-0 py-1 font-script text-2xl leading-8 text-zinc-300">
            {f.scriptLines.map((line, i) => (
              <span key={i} className="block whitespace-nowrap">
                {line}
              </span>
            ))}
          </div>
        )}
      </div>
      {f.copyright && (
        <div className="border-t border-white/5 px-4 py-4 text-center text-[10px] text-zinc-600 md:px-6">
          {f.copyright}
        </div>
      )}
    </footer>
  );
}

export default function Layout() {
  const [modal, setModal] = useState(false);
  const loc = useLocation();
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const section = loc.hash ? document.getElementById(loc.hash.slice(1)) : null;
      if (section) section.scrollIntoView({ behavior: "smooth" });
      else window.scrollTo(0, 0);
    });
    return () => cancelAnimationFrame(frame);
  }, [loc.pathname, loc.hash]);
  const [modalComment, setModalComment] = useState("");
  useEffect(() => {
    const h = (event: Event) => {
      const detail = (event as CustomEvent<{ comment?: string }>).detail;
      setModalComment(detail?.comment || "");
      setModal(true);
    };
    window.addEventListener("gsetup:request", h);
    return () => window.removeEventListener("gsetup:request", h);
  }, []);
  return (
    <div className="min-h-screen">
      <Header onRequest={() => setModal(true)} />
      <Outlet />
      <Footer />
      <SelectionBar onOpen={() => setModal(true)} />
      {modal && (
        <RequestModal
          initialComment={modalComment}
          requestKind={loc.pathname === "/design" ? "design" : loc.pathname === "/mounting" ? "mounting" : "general"}
          onClose={() => {
            setModal(false);
            setModalComment("");
          }}
        />
      )}
    </div>
  );
}

function SelectionBar({ onOpen }: { onOpen: () => void }) {
  const sel = useSelection();
  if (!sel.length) return null;
  return (
    <div className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4">
      <div className="flex items-center gap-4 rounded-2xl border border-neon/40 bg-[#0c1216]/95 px-5 py-3 shadow-[0_0_40px_rgba(145,239,77,0.2)] backdrop-blur">
        <div className="text-sm">
          В подборке: <b className="text-neon">{sel.length}</b>
        </div>
        <button onClick={onOpen} className="btn-neon rounded-lg px-4 py-2 text-[11px]">
          Получить подборку под мою комнату
        </button>
      </div>
    </div>
  );
}


