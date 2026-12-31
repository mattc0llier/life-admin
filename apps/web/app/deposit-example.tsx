"use client";

import { Fragment, useState } from "react";
import styles from "./page.module.css";

const documents = [
  {
    name: "Conveyancer’s email",
    byline: "Sam Reed to Alex Morgan",
    reference: "16 April",
    title: "Proof of deposit",
    content: (
      <>
        <p>
          For your purchase of 14 Ash Grove, please confirm the source of funds
          for the £42,000 deposit.
        </p>
        <p>
          We have noted the incoming payment of £10,000 from J&nbsp;Morgan.
          Please confirm whether this is a gift or{" "}
          <mark>repayable in full or in part</mark>.
        </p>
      </>
    ),
    question: "What does “in part” mean?",
    explanation:
      "Sam is asking if you have to pay back any of the £10,000, even if you can keep the rest.",
  },
  {
    name: "Bank statement",
    byline: "Alex Morgan",
    reference: "Page 2 of 4",
    title: "April statement",
    content: (
      <table aria-label="Credits to Alex Morgan’s account">
        <thead>
          <tr>
            <th>Date</th>
            <th>Description</th>
            <th>Credit</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>3 Apr</td>
            <td>Savings transfer</td>
            <td>£32,000</td>
          </tr>
          <tr className={styles.highlight}>
            <td>12 Apr</td>
            <td>Transfer from J&nbsp;Morgan</td>
            <td>£10,000</td>
          </tr>
        </tbody>
      </table>
    ),
    question: "Was the £10,000 a gift?",
    explanation:
      "The statement shows who sent the money and when. It can’t tell Sam whether J\u00a0Morgan expects you to pay it back.",
  },
] as const;

export function DepositExample() {
  const [selected, setSelected] = useState<(typeof documents)[number]["name"]>(
    documents[0].name,
  );

  return (
    <section
      className={styles.example}
      aria-label="Example from a fictional home purchase"
    >
      <div
        role="group"
        aria-label="Choose a sample document"
        className={styles.switcher}
      >
        {documents.map((doc) => (
          <button
            key={doc.name}
            type="button"
            aria-controls="document"
            aria-pressed={selected === doc.name}
            onClick={() => setSelected(doc.name)}
          >
            {doc.name}
          </button>
        ))}
      </div>

      <div
        id="document"
        className={styles.document}
        aria-live="polite"
        aria-atomic="true"
      >
        {documents.map((doc) => (
          <Fragment key={doc.name}>
            <article
              className={styles.paper}
              aria-hidden={selected !== doc.name}
            >
              <div className={styles.byline}>
                <span>{doc.byline}</span>
                <span>{doc.reference}</span>
              </div>
              <h2>{doc.title}</h2>
              {doc.content}
            </article>
            <div
              className={styles.explanation}
              aria-hidden={selected !== doc.name}
            >
              <h3>{doc.question}</h3>
              <p>{doc.explanation}</p>
            </div>
          </Fragment>
        ))}
      </div>
    </section>
  );
}
