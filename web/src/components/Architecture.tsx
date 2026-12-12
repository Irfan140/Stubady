import archImg from "../assets/stubady_architecture.png";

export function Architecture() {
  return (
    <section id="architecture" className="bg-night text-white">
      <div className="wrap block-pad">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="kicker text-[#c7baff]">Architecture</p>
            <h2>How Stubady finds an answer</h2>
          </div>
          <a href={archImg} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/40 px-5 py-3 font-semibold hover:bg-white/10">
            Open full diagram ↗
          </a>
        </div>
        <p className="mt-5 max-w-2xl leading-relaxed text-[#d7d4e7]">
          A background worker splits your sources into searchable passages. When you ask a question,
          Stubady looks for relevant passages in that study set and uses them to write a reply.
        </p>
        <a href={archImg} target="_blank" rel="noopener noreferrer" className="mt-9 block cursor-zoom-in">
          <img src={archImg} loading="lazy" width="1672" height="941" className="w-full rounded-2xl border border-white/15"
            alt="Full-size Stubady architecture diagram showing the mobile app, API, ingestion queue, storage and AI services" />
        </a>
      </div>
    </section>
  );
}
