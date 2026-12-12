import mascot from "../assets/icon.png";
import { CardsIcon, ChatIcon, SummaryIcon } from "./icons";

export function ProductVisual() {
  return (
    <div className="art" aria-hidden="true">
      <svg viewBox="0 0 560 500" fill="none" stroke="#9275e5" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path strokeDasharray="6 9" d="M12 295c105-8 51-120 15-65-25 39 46 61 100-32M425 126c47-13 67-35 75-60"/>
        <path fill="#e9e1ff" d="m456 43 84-28-32 68-16-25-36-15Z"/>
        <path d="m492 58 48-43-59 39 1 20 10-16"/>
        <path stroke="#ffac47" strokeWidth="5" d="m140 77-14-16m37 1-5-23m-36 62-24-8"/>
        <path d="M420 456q38 21 72 0t36-43m-14 8 16-12 5 17"/>
      </svg>
      <img src={mascot} alt="" width="1254" height="1254" fetchPriority="high" />
      <span className="sticker chat"><ChatIcon /> AI chat</span>
      <span className="sticker notes"><SummaryIcon /> Summaries</span>
      <span className="sticker cards"><CardsIcon /> Flashcards</span>
    </div>
  );
}
