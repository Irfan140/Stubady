import { useState } from "react";
import { CardsIcon, ChatIcon, SummaryIcon } from "./icons";

const questions = [
  ["Where does photosynthesis happen?", "Mostly in the chloroplasts of leaf cells."],
  ["What captures light energy?", "Chlorophyll, the green pigment in chloroplasts, absorbs light."],
  ["What does the plant produce?", "It makes sugars and releases oxygen."],
];

export function StudyTools() {
  const [question, setQuestion] = useState(0);
  const [card, setCard] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [short, setShort] = useState(false);
  return (
    <section id="tools" className="wrap block-pad text-center">
      <p className="kicker text-brand">Study tools</p>
      <h2>Three ways to study your notes</h2>
      <p className="mt-4 text-muted">Try each tool with a sample biology lesson.</p>
      <div className="mt-10 grid gap-5 text-left lg:grid-cols-3">
        <article className="tool chat">
          <ChatIcon />
          <h3>Ask AI</h3>
          <p>Ask a question and check the passage behind the answer.</p>
          <div className="sample" aria-live="polite">
            <b>{questions[question][0]}</b>
            <p>{questions[question][1]}</p>
            <details><summary>Leaf biology.pdf · p. 4</summary>
              <p>Leaf cells contain chloroplasts where photosynthesis takes place. Chlorophyll absorbs light energy to help the plant make sugars and release oxygen.</p>
            </details>
          </div>
          <button onClick={() => setQuestion((question + 1) % questions.length)}>Next question →</button>
        </article>
        <article className="tool notes">
          <SummaryIcon />
          <h3>Summaries</h3>
          <p>Pull out the key ideas before a lecture or an exam.</p>
          <div className="sample" aria-live="polite">
            <b>Photosynthesis</b>
            <p>{short ? "Plants use light to make sugars and release oxygen." :
              <>In the chloroplasts of leaf cells, <mark>chlorophyll absorbs light</mark>. The plant uses that energy to make sugars from water and carbon dioxide, releasing oxygen.</>}</p>
          </div>
          <button onClick={() => setShort(!short)}>{short ? "Read original note" : "Show summary"} →</button>
        </article>
        <article className="tool cards">
          <CardsIcon />
          <h3>Flashcards</h3>
          <p>Test your memory one question at a time, then flip to check.</p>
          <button className="sample text-center" onClick={() => setFlipped(!flipped)} aria-live="polite">
            <small>{flipped ? "Answer" : "Question"} · {card+1} / {questions.length}</small>
            <b>{questions[card][flipped ? 1 : 0]}</b>
            <span>↻ Flip card</span>
          </button>
          <button onClick={() => { setCard((card + 1) % questions.length); setFlipped(false); }}>Next card →</button>
        </article>
      </div>
    </section>
  );
}
