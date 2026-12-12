import { useRef, useState } from "react";
import type { Route } from "../router";
import { PlayLink } from "./PlayLink";
import { Logo } from "./Logo";

const links = [
  ["#tools", "Study tools"], ["#how", "How it works"],
  ["#architecture", "Architecture"], ["#faq", "FAQ"], ["#/privacy", "Privacy"],
];

export function SiteHeader({ route }: { route: Route }) {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-paper/95 backdrop-blur-md"
      onKeyDown={event => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}>
      <div className="wrap flex h-(--header-height) items-center justify-between gap-3">
        <Logo />
        <button ref={toggle} className="order-last size-10 text-2xl lg:hidden" aria-controls="primary"
          aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? "×" : "☰"}
        </button>
        <nav id="primary" aria-label="Primary" className={open ? "menu expanded" : "menu"}>
          {links.map(([href, label]) => (
            <a key={href} href={href} onClick={() => setOpen(false)}
              aria-current={route === "privacy" && href === "#/privacy" ? "page" : undefined}>{label}</a>
          ))}
        </nav>
        <PlayLink compact />
      </div>
    </header>
  );
}
