export function Logo() {
  return (
    <a href="#/" onClick={() => window.scrollTo({ top: 0 })} aria-label="Stubady home" className="inline-flex shrink-0 items-center gap-1 text-[21px] min-[360px]:gap-2 min-[360px]:text-[26px] font-extrabold tracking-[-.06em]">
      <img src="/favicon.png" width="42" height="42" alt="" />
      Stubady
    </a>
  );
}
