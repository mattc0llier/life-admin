import Image from "next/image";
import { Arrow } from "@repo/ui/arrow";
import styles from "./page.module.css";

const review = "/flow/index.html";

const steps = [
  {
    title: "Gather the evidence",
    text: "Start with a form and choose the records that belong with it. Keep the relevant pages together in one file.",
  },
  {
    title: "Check each answer",
    text: "Follow a suggested answer back to the exact line it came from. When two documents disagree, you decide which detail to use.",
  },
  {
    title: "Read the small print",
    text: "Select a clause to see what it means in plain English, with the original wording still in view.",
  },
];

function Ledger() {
  return (
    <div className={styles.stillLife} aria-hidden="true">
      <div className={styles.papers}>
        <div className={styles.sheet}>
          <span>Statement</span>
          <span>April</span>
        </div>
        <div className={styles.letter}>
          <span>14 Ash Grove</span>
          <div className={styles.highlight} />
        </div>
        <div className={styles.book}>
          <div className={styles.ribbon} />
          <div className={styles.cover}>
            <div className={styles.foil}>
              <span>Personal records</span>
              <Image
                src="/life-admin-symbol-reverse.svg"
                alt=""
                width={110}
                height={110}
              />
              <Image
                src="/life-admin-type-only.svg"
                alt=""
                width={146}
                height={34}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <div className={styles.wrap} id="top">
      <header className={styles.header}>
        <Image
          priority
          src="/life-admin.svg"
          width={172}
          height={34}
          alt="Life Admin"
        />
        <nav aria-label="Main navigation">
          <a href="#how">How it works</a>
          <a href="#source">Open source</a>
          <a className={styles.headerLink} href={review}>
            View demo <Arrow direction="out" />
          </a>
        </nav>
      </header>
      <main>
        <section className={styles.hero} aria-labelledby="headline">
          <div>
            <p className={styles.eyebrow}>An open-source project for Codex</p>
            <h1 id="headline">
              Paperwork,
              <br />
              <em>in plain English.</em>
            </h1>
            <p className={styles.intro}>
              Life Admin helps you fill in forms, check where each answer came
              from and understand what you’re signing.
            </p>
            <a className={styles.primary} href={review}>
              Try a sample review <Arrow />
            </a>
            <p className={styles.note}>
              Interactive preview with fictional documents
            </p>
          </div>
          <Ledger />
        </section>
        <section className={styles.how} id="how" aria-labelledby="how-title">
          <div>
            <p className={styles.eyebrow}>How it works</p>
            <h2 id="how-title">
              A closer look at
              <br />
              <em>the details.</em>
            </h2>
          </div>
          <ol>
            {steps.map((s, i) => (
              <li key={s.title}>
                <span>0{i + 1}</span>
                <div>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <section className={styles.example}>
          <p className={styles.eyebrow}>
            Sample file &nbsp; / &nbsp; Home purchase
          </p>
          <h2>
            Where did the <em>deposit</em> come from?
          </h2>
          <p>
            Review a £10,000 transfer at 14 Ash Grove. Try the same question in
            four different layouts, from a side-by-side desk to a case history.
          </p>
          <a className={styles.textLink} href={review}>
            Open the file <Arrow />
          </a>
        </section>
        <section
          className={styles.funding}
          id="source"
          aria-labelledby="open-title"
        >
          <h2 id="open-title">
            Open source.
            <br />
            <em>One contribution.</em>
          </h2>
          <div>
            <p>
              The extension is in design. At launch, the code will be free to
              build and use. A one-time donation of{" "}
              <strong>$5 USD or more</strong> will include the ready-to-install
              extension and lifetime updates.
            </p>
            <p>
              There’s no subscription or charge per document. This preview uses
              sample data and takes no payments.
            </p>
            <a
              className={styles.textLink}
              href={review}
              download="Life-Admin-Review.html"
            >
              Download the offline demo <Arrow direction="down" />
            </a>
          </div>
        </section>
      </main>
      <footer className={styles.footer}>
        <Image src="/life-admin-symbol.svg" alt="" width={24} height={24} />
        <span>Life Admin &nbsp; / &nbsp; Design preview</span>
        <a href="#top">
          Back to top <Arrow direction="up" />
        </a>
      </footer>
    </div>
  );
}
