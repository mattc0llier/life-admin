import { useState, useEffect, useRef, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUp,
  ChevronRight,
  FileText,
  House,
  Link2,
  Paperclip,
  Plus,
  Search,
  Check,
  Download,
  Trash2,
  MoreHorizontal,
  X,
  LoaderCircle,
  ArrowUpRight,
} from "lucide-react";
import {
  download,
  forget,
  listStored,
  persist,
  prepare,
  readLink,
  type DocumentItem,
} from "./documents";
import { Modal } from "./Modal";
import "./styles.css";

const Editor = lazy(() => import("./Editor"));
const statusTime = new Intl.DateTimeFormat(undefined, {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
const byDate = (a: DocumentItem, b: DocumentItem) => b.updated - a.updated;
function navigate(route: string) {
  window.location.hash = route;
}
function routeNow() {
  return window.location.hash.slice(1) || "new";
}
function newId() {
  return (
    crypto.randomUUID?.() ||
    Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-")
  );
}

function Start({
  onOpen,
  latest,
}: {
  onOpen: (item: DocumentItem) => void;
  latest?: DocumentItem;
}) {
  const file = useRef<HTMLInputElement>(null);
  const job = useRef<AbortController | null>(null);
  const [link, setLink] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const paste = link.trim().length > 0;
  useEffect(() => () => job.current?.abort(), []);
  async function load(input: File | "sample" | "url") {
    if (job.current) return;
    const ctrl = new AbortController();
    job.current = ctrl;
    setBusy(true);
    setError("");
    const timeout = setTimeout(() => ctrl.abort("timeout"), 30000);
    try {
      const sample = input === "sample";
      const source = sample
        ? {
            bytes: await (await import("./sample")).samplePdf(""),
            name: "Cedar Street rental.pdf",
          }
        : await prepare(
            input === "url" ? await readLink(link, ctrl.signal) : input,
          );
      if (ctrl.signal.aborted) return;
      const reader = await (await import("./pdf")).openPdf(source.bytes);
      try {
        const spots = sample
          ? [(await import("./sample")).signatureSpot]
          : await reader.spots();
        if (!ctrl.signal.aborted)
          onOpen({
            ...source,
            id: newId(),
            sample,
            status: "Draft",
            page: 1,
            updated: Date.now(),
            keep: false,
            marks: [],
            spots,
          });
      } finally {
        reader.dispose();
      }
    } catch (e) {
      if (!ctrl.signal.aborted)
        setError(
          e instanceof Error
            ? e.message
            : "Couldn’t open the file. Try another copy.",
        );
    } finally {
      clearTimeout(timeout);
      if (ctrl.signal.reason === "timeout")
        setError(
          "This took too long. Try downloading the document and opening it as a file.",
        );
      if (job.current === ctrl) {
        job.current = null;
        setBusy(false);
      }
    }
  }
  function pick(files: FileList | null) {
    setDrag(false);
    if (files?.length === 1) void load(files[0]);
    else if (files?.length) setError("Open one document at a time.");
  }
  return (
    <main
      className="start"
      onDragOver={(e) => {
        e.preventDefault();
        if (e.dataTransfer.types.includes("Files")) setDrag(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setDrag(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        pick(e.dataTransfer.files);
      }}
    >
      <div className="intake">
        <h1>Let’s complete a document</h1>
        <form
          className={"composer" + (drag ? " dropping" : "")}
          onSubmit={(e) => {
            e.preventDefault();
            if (paste) void load("url");
            else file.current?.click();
          }}
        >
          <input
            type="file"
            hidden
            ref={file}
            accept=".pdf,.jpeg,.jpg,.png,application/pdf,image/png,image/jpeg"
            onChange={(e) => {
              pick(e.target.files);
              e.target.value = "";
            }}
          />
          <label className="link-line">
            <Link2 />
            <input
              aria-label="Document link"
              inputMode="url"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder={
                drag ? "Drop your document here" : "Paste a document link"
              }
              disabled={busy}
              value={link}
              onChange={(e) => {
                setLink(e.target.value);
                setError("");
              }}
            />
          </label>
          <div className="composer-actions">
            <button
              type="button"
              disabled={busy}
              className={paste ? "btn subtle" : "btn primary"}
              onClick={() => file.current?.click()}
            >
              <Paperclip />
              Upload file
            </button>
            {busy ? (
              <button
                type="button"
                className="btn ghost"
                onClick={() => {
                  job.current?.abort();
                  setBusy(false);
                  job.current = null;
                }}
              >
                <LoaderCircle className="spin" />
                Cancel
              </button>
            ) : paste ? (
              <button className="btn primary" type="submit">
                Open link <ArrowUp />
              </button>
            ) : (
              <span className="filehint">PDF, JPG or PNG</span>
            )}
          </div>
        </form>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <div className="paths">
          <button
            className="sample-action"
            disabled={busy}
            onClick={() => load("sample")}
          >
            <FileText />
            Try a sample document
            <ArrowUpRight />
          </button>
          {latest && (
            <button
              className="resume"
              onClick={() => navigate("doc/" + latest.id)}
            >
              Resume <span>{latest.name}</span>
              <ChevronRight />
            </button>
          )}
        </div>
      </div>
    </main>
  );
}

type Commit = (item: DocumentItem) => Promise<boolean>;
function Home({
  items,
  commit,
  remove,
}: {
  items: DocumentItem[];
  commit: Commit;
  remove: (id: string) => Promise<void>;
}) {
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [manage, setManage] = useState<DocumentItem>();
  const [confirm, setConfirm] = useState(false);
  const [working, setWorking] = useState(false);
  const visible = items.filter(
    (i) =>
      (filter === "All" || i.status === filter) &&
      i.name.toLowerCase().includes(query.toLowerCase().trim()),
  );
  function close() {
    setManage(undefined);
    setConfirm(false);
  }
  return (
    <main className="home">
      <h1>Documents</h1>
      {!items.length ? (
        <div className="empty">
          <p>Your drafts and signed copies will appear here.</p>
        </div>
      ) : (
        <>
          <div className="filters">
            <div role="group" aria-label="Filter documents">
              {["All", "Draft", "Saved", "Signed"].map((f) => (
                <button
                  key={f}
                  aria-pressed={filter === f}
                  onClick={() => setFilter(f)}
                >
                  {f === "Draft" ? "Drafts" : f}
                </button>
              ))}
            </div>
            <label>
              <Search />
              <input
                type="search"
                placeholder="Search documents"
                aria-label="Search documents"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
          </div>
          <ul className="history">
            {visible.map((item) => (
              <li key={item.id}>
                <button
                  className="row"
                  onClick={() => navigate("doc/" + item.id)}
                >
                  <FileText />
                  <span className="row-name">
                    {item.name}
                    <small>
                      {statusTime.format(item.updated)} ·{" "}
                      {item.keep ? "On this device" : "This tab"}
                    </small>
                  </span>
                  <span className="status">
                    {item.status === "Signed" && <Check />}
                    {item.status}
                  </span>
                </button>
                <button
                  aria-label={"Manage " + item.name}
                  className="icon"
                  onClick={() => setManage(item)}
                >
                  <MoreHorizontal />
                </button>
              </li>
            ))}
          </ul>
          {!visible.length && <p className="empty">No matching documents.</p>}
          <p className="footnote">
            Documents marked “This tab” disappear on reload. Use the menu beside
            a document to keep it on this device.
          </p>
        </>
      )}
      {manage && (
        <Modal close={close} title={manage.name}>
          {confirm ? (
            <>
              <p>
                Remove this document and its edits from Home? Downloads won’t be
                affected.
              </p>
              <div className="actions">
                <button className="btn ghost" onClick={close}>
                  Cancel
                </button>
                <button
                  className="btn danger"
                  disabled={working}
                  onClick={async () => {
                    setWorking(true);
                    await remove(manage.id);
                    setWorking(false);
                    close();
                  }}
                >
                  Remove document
                </button>
              </div>
            </>
          ) : (
            <>
              <p>
                {manage.keep
                  ? "This browser keeps a local copy. Move it to this tab only to remove it from device history."
                  : "Keeping this document stores its contents and edits in this browser. Anyone using this browser profile could see it."}
              </p>
              <div className="options">
                <button
                  disabled={working}
                  onClick={async () => {
                    setWorking(true);
                    await commit({ ...manage, keep: !manage.keep });
                    setWorking(false);
                    close();
                  }}
                >
                  {manage.keep
                    ? "Keep in this tab only"
                    : "Keep on this device"}
                </button>
                {manage.status !== "Draft" && (
                  <button
                    onClick={() => {
                      download(manage);
                      close();
                    }}
                  >
                    <Download />
                    Download PDF
                  </button>
                )}
                <button className="delete" onClick={() => setConfirm(true)}>
                  <Trash2 />
                  Remove
                </button>
              </div>
            </>
          )}
        </Modal>
      )}
    </main>
  );
}

function App() {
  const [route, setRoute] = useState(routeNow);
  const [items, setItems] = useState<DocumentItem[]>([]);
  const [notice, setNotice] = useState("");
  const [ready, setReady] = useState(false);
  const writes = useRef(Promise.resolve());
  function enqueue(work: () => Promise<unknown>) {
    const job = writes.current.then(work);
    writes.current = job.then(
      () => {},
      () => {},
    );
    return job;
  }
  useEffect(() => {
    const changed = () => {
      setRoute(routeNow());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", changed);
    listStored()
      .then((records) => setItems(records.sort(byDate)))
      .catch(() =>
        setNotice(
          "Device storage is unavailable. Documents can still be used in this tab.",
        ),
      )
      .finally(() => setReady(true));
    return () => window.removeEventListener("hashchange", changed);
  }, []);
  const active = items.find((i) => route === "doc/" + i.id);
  const isHome = route === "home";
  const missing = ready && route.startsWith("doc/") && !active;
  const update = (doc: DocumentItem) =>
    setItems((list) =>
      [doc, ...list.filter((d) => d.id !== doc.id)].sort(byDate),
    );
  async function commit(doc: DocumentItem) {
    // Keep the page and drag positions current even while storage is catching up.
    const wasKept = items.find((i) => i.id === doc.id)?.keep;
    const editing = doc.keep && wasKept && doc.status === "Draft";
    if (editing) update(doc);
    try {
      if (doc.keep) await enqueue(() => persist(doc));
      else if (wasKept) await enqueue(() => forget(doc.id));
      if (!editing) update(doc);
      return true;
    } catch {
      setNotice(
        editing
          ? "The latest edit is only in this tab. Save or download a copy before leaving."
          : "Couldn’t update device storage. Check available space and try again.",
      );
      return false;
    }
  }
  async function remove(id: string) {
    try {
      if (items.find((i) => i.id === id)?.keep) await enqueue(() => forget(id));
      setItems((list) => list.filter((d) => d.id !== id));
    } catch {
      setNotice("This document couldn’t be removed. Try again.");
    }
  }
  return (
    <div className="app">
      <header className="topbar">
        <button
          className="brand"
          onClick={() => navigate("home")}
          aria-label="Life Admin home"
        >
          <svg viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">
            <path d="M4 6 H61 L73 18 H96 V31 H4Z M4 39 H45 L58 51 H96 V64 H4Z M4 72 H29 L42 84 H96 V97 H4Z" />
          </svg>
          <span>Life Admin</span>
        </button>
        {active && <span className="filename">{active.name}</span>}
        <div className="top-actions">
          {!isHome && (
            <button className="btn ghost" onClick={() => navigate("home")}>
              <House />
              Home
            </button>
          )}
          {(isHome || active) && (
            <button
              className="btn ghost new"
              onClick={() => navigate("new")}
              aria-label="New document"
            >
              <Plus />
              <span>New document</span>
            </button>
          )}
        </div>
      </header>
      {missing && (
        <div className="notice" role="status">
          This document isn’t available in this tab. Open the file again or
          check Home.
          <button
            className="icon"
            aria-label="Dismiss"
            onClick={() => navigate("new")}
          >
            <X />
          </button>
        </div>
      )}
      {notice && (
        <div className="notice" role="alert">
          {notice}
          <button
            className="icon"
            onClick={() => setNotice("")}
            aria-label="Dismiss"
          >
            <X />
          </button>
        </div>
      )}
      {!ready ? (
        <p className="loading">Opening…</p>
      ) : active ? (
        <Suspense fallback={<p className="loading">Opening document…</p>}>
          <Editor key={active.id} doc={active} commit={commit} />
        </Suspense>
      ) : isHome ? (
        <Home items={items} commit={commit} remove={remove} />
      ) : (
        <Start
          latest={items.find((i) => i.status === "Draft")}
          onOpen={(doc) => {
            update(doc);
            navigate("doc/" + doc.id);
          }}
        />
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
