import { ArrowRightIcon } from "./icons";

const playURL = "https://play.google.com/store/apps/details?id=com.irfan140.studbady";

export function PlayLink({ compact = false }: { compact?: boolean }) {
  return (
    <a href={playURL} className={compact ? "app-link" : "play-link"} target="_blank" rel="noopener noreferrer">
      {compact ? <>Get the app <ArrowRightIcon className="size-5 -rotate-45" /></> : <>
        <svg viewBox="0 0 30 32" width="28" aria-hidden="true">
          <path fill="#43bfff" d="M2 1Q1 2 1 4v24q0 2 1 3l15-15Z"/>
          <path fill="#30d485" d="M2 1Q3 0 6 2l16 9-5 5Z"/>
          <path fill="#ffcf42" d="m22 11 6 3q3 2 0 4l-6 3-5-5Z"/>
          <path fill="#ff5059" d="M2 31q1 1 4-1l16-9-5-5Z"/>
        </svg>
        <span><small>Get it on</small>Google Play</span>
      </>}
    </a>
  );
}
