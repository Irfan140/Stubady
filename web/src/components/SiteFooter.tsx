import { Logo } from "./Logo";
import { PlayLink } from "./PlayLink";

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-paper">
      <div className="wrap flex flex-wrap items-center justify-between gap-8 py-10">
        <div><Logo /><p className="mt-2 text-sm text-muted">© {new Date().getFullYear()} Stubady</p></div>
        <nav className="flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold" aria-label="Footer">
          <a href="#tools">Study tools</a><a href="#data">Your data</a>
          <a href="#/privacy">Privacy policy</a><a href="#/delete-account">Delete account</a>
        </nav>
        <PlayLink />
      </div>
    </footer>
  );
}
