import { Link } from "react-router-dom";
import logo from "../assets/gsetup-logo-original.svg";

interface LogoProps {
  small?: boolean;
  showSubtitle?: boolean;
  className?: string;
  asLink?: boolean;
}

export default function Logo({
  small = false,
  showSubtitle = false,
  className = "",
  asLink = true,
}: LogoProps) {
  const content = (
    <span className={`logo-lockup inline-flex max-w-full flex-col ${className}`}>
      <img
        src={logo}
        width={227}
        height={85}
        alt={asLink ? "" : "GSETUP"}
        aria-hidden={asLink ? true : undefined}
        className={`block h-auto max-w-full object-contain ${small ? "w-[190px]" : "w-[227px]"}`}
      />
      {showSubtitle && (
        <span className="-mt-2 text-[8px] font-semibold uppercase tracking-[0.15em] text-zinc-400">
          Пространство · Технологии · Эмоции
        </span>
      )}
    </span>
  );

  if (!asLink) return content;
  return (
    <Link
      to="/"
      className="inline-flex shrink-0 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neon"
      aria-label="GSETUP — на главную"
    >
      {content}
    </Link>
  );
}
