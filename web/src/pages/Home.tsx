import { Architecture } from "../components/Architecture";
import { PlayLink } from "../components/PlayLink";
import { ProductVisual } from "../components/ProductVisual";
import { StudyTools } from "../components/StudyTools";
import { NoteIcon, PdfIcon, SourceIcon, ShieldIcon } from "../components/icons";

const steps = [
  ["Create a study set", "Give each subject its own space in your library. Try “Biology 101” for your first set."],
  ["Add your materials", "Upload a PDF, paste your class notes or add a web link. Stubady marks each source as ready when processing finishes."],
  ["Start revising", "Ask about a tricky topic, read a summary or practise with flashcards. Return to your set to pick up where you left off."],
];
const faq = [
  ["What can I add to a study set?", "Mix PDF documents, typed or pasted notes and web links in one set. Only sources marked ready are used for revision."],
  ["How can I check an AI answer?", "Open the passages under a reply to compare it with your material. AI can make mistakes, so check important details against the original."],
  ["Do I need a Google account?", "You can sign up with your email and password or use Google. Google sign-in shares basic profile information such as your name, email and profile picture."],
  ["Where can I find a previous chat?", "Open the Chats tab in a study set or look in Activity for recent conversations."],
  ["Can I remove my materials?", "Yes. Remove individual sources from a study set or delete the entire set. You can also request account deletion from Settings."],
];

export function Home() {
  return (
    <main className="landing">
      <section id="why" className="hero">
        <div className="wrap grid items-center lg:grid-cols-2">
          <div>
            <h1>Meet your AI<br/><span>study buddy.<svg viewBox="0 0 460 25" preserveAspectRatio="none" aria-hidden="true">
              <path fill="#ffca54" d="M3 19Q165-12 456 10Q470 14 450 19Q206 6 7 25Z"/>
            </svg></span></h1>
            <p className="intro">Turn your PDFs, notes and links into flashcards, summaries and AI chats with citations from your own materials.</p>
            <div className="flex flex-wrap items-center gap-6 max-lg:justify-center">
              <PlayLink />
              <a href="#how" className="flex items-center gap-2 font-semibold hover:text-brand">See how it works <span aria-hidden="true">↓</span></a>
            </div>
          </div>
          <ProductVisual />
        </div>
      </section>
      <div className="bg-card">
        <StudyTools />
      </div>
      <section id="how" className="wrap block-pad grid items-center gap-12 md:grid-cols-2">
        <div>
          <p className="kicker text-brand">How it works</p>
          <h2>One study set for every subject</h2>
          <div className="mt-7 flex flex-wrap gap-3 text-sm font-semibold">
            {([[PdfIcon,"PDFs"],[NoteIcon,"Notes"],[SourceIcon,"Web links"]] as const).map(([Icon,label]) =>
              <span key={label} className="flex items-center gap-2 rounded-xl border border-line bg-white p-3"><Icon className="size-5 text-brand"/>{label}</span>)}
          </div>
        </div>
        <ol className="divide-y divide-line">
          {steps.map(([title, text], index) => <li className="flex gap-5 py-6" key={title}>
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-tint font-extrabold text-brand">{index+1}</span>
            <div><h3 className="text-xl font-extrabold">{title}</h3><p className="mt-2 leading-relaxed text-muted">{text}</p></div>
          </li>)}
        </ol>
      </section>
      <Architecture />
      <section id="data" className="wrap grid gap-6 py-16 md:grid-cols-2">
        <div><ShieldIcon className="mb-4 size-10 text-brand"/><h2>Your data, your choice</h2></div>
        <div className="leading-relaxed text-muted">
          <p>Sign in with Google or email. Choose which sources to add and remove them whenever you like. You can disconnect Google from your <a className="u-link" href="https://myaccount.google.com/permissions">account permissions</a>.</p>
          <div className="mt-5 flex flex-wrap gap-5 font-semibold text-brand"><a href="#/privacy">Privacy policy →</a><a href="#/delete-account">Delete account →</a></div>
        </div>
      </section>
      <section id="faq" className="bg-white">
        <div className="wrap block-pad grid gap-8 md:grid-cols-[2fr_3fr]">
          <div><p className="kicker text-brand">FAQ</p><h2>Common questions</h2></div>
          <div>{faq.map(([title, text]) => <details className="question" key={title}>
            <summary>{title}</summary><p className="pb-6 leading-relaxed text-muted">{text}</p>
          </details>)}</div>
        </div>
      </section>
    </main>
  );
}
