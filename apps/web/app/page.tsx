import Image from "next/image";
import { Arrow } from "@repo/ui/arrow";
import { DepositExample } from "./deposit-example";
import styles from "./page.module.css";

const review = "/flow/index.html";
const repository = "https://github.com/mattc0llier/life-admin";

export default function Home() {
  return (
    <div className={styles.wrap}>
      <header className={styles.header}>
        <Image
          priority
          src="/life-admin.svg"
          width={172}
          height={34}
          alt="Life Admin"
        />
        <nav aria-label="Main navigation">
          <a href="#source">Availability</a>
          <a href={repository}>
            GitHub <Arrow direction="out" />
          </a>
        </nav>
      </header>
      <main>
        <section className={styles.hero} aria-labelledby="headline" id="how">
          <div className={styles.intro}>
            <h1 id="headline">
              Paperwork in <em>plain English</em>
            </h1>
            <p>
              We’re building Life Admin for Codex to help you fill in forms,
              check each answer against your records and understand what you’re
              signing.
            </p>
            <a className={styles.primary} href={review}>
              Try a sample review
            </a>
          </div>
          <DepositExample />
        </section>

        <section
          className={styles.access}
          id="source"
          aria-labelledby="access-title"
        >
          <div className={styles.book} aria-hidden="true">
            <Image
              src="/life-admin-symbol-reverse.svg"
              alt=""
              width={54}
              height={54}
            />
            <Image
              src="/life-admin-type-only.svg"
              alt=""
              width={85}
              height={20}
            />
          </div>
          <div>
            <h2 id="access-title">Can I use it today?</h2>
            <p>
              The preview uses a fictional home purchase. You can’t upload
              personal documents yet.{" "}
              <a href={review} download="Life-Admin-Review.html">
                Download the offline preview
              </a>
            </p>
          </div>
          <div>
            <h2>What will it cost?</h2>
            <p>
              The extension will be open source and free to build. A one-time
              donation of <strong>$5 USD or more</strong> will get you the
              installer and lifetime updates.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
