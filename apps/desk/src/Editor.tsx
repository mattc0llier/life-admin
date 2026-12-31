import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Minus,
  Plus,
  Signature as Ink,
  Trash2,
  Type,
  X,
} from "lucide-react";
import { openPdf, savePdf, type Mark, type Reader, type Spot } from "./pdf";
import { incomeSpot, noticeSpot, samplePdf } from "./sample";
import { Modal } from "./Modal";
import { Signature } from "./Signature";
import { download, type DocumentItem } from "./documents";

type Tool = Mark["kind"];
type Pick = { x: number; y: number; kind: Tool; spot?: Spot };
type Panel = "income" | "notice" | "sign";

function position({ x, y, width, height }: Spot | Mark): CSSProperties {
  return {
    left: x * 100 + "%",
    top: y * 100 + "%",
    width: width * 100 + "%",
    height: height * 100 + "%",
  };
}
const bound = (num: number, min: number, max: number) =>
  Math.max(min, Math.min(max, num));
const touched = (slot: Spot, mark: Mark) =>
  mark.page === slot.page &&
  mark.kind === "signature" &&
  mark.x + mark.width * 0.5 >= slot.x &&
  mark.x + mark.width * 0.5 <= slot.x + slot.width &&
  mark.y + mark.height * 0.5 >= slot.y &&
  mark.y + mark.height * 0.5 <= slot.y + slot.height;
const today = () =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date());

function TextInput({
  close,
  apply,
}: {
  close: () => void;
  apply: (png: string, ratio: number, width: number) => void;
}) {
  const [value, setValue] = useState("");
  return (
    <Modal close={close} title="Add text">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const text = value.trim();
          if (!text) return;
          const canvas = document.createElement("canvas");
          const ctx = canvas.getContext("2d")!;
          ctx.font = "52px Arial, sans-serif";
          canvas.width = Math.ceil(ctx.measureText(text).width) + 16;
          canvas.height = 72;
          ctx.font = "52px Arial, sans-serif";
          ctx.fillText(text, 8, 53);
          apply(
            canvas.toDataURL(),
            canvas.width / canvas.height,
            canvas.width / 4,
          );
        }}
      >
        <input
          autoFocus
          required
          aria-label="Text"
          autoComplete="off"
          className="entry"
          value={value}
          maxLength={120}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Enter a name, date or answer"
        />
        <div className="actions">
          <button type="button" className="btn ghost" onClick={close}>
            Cancel
          </button>
          <button disabled={!value.trim()} className="btn primary">
            Place text
          </button>
        </div>
      </form>
    </Modal>
  );
}

type Props = {
  doc: DocumentItem;
  commit: (doc: DocumentItem) => Promise<boolean>;
};
export default function Editor({ doc, commit }: Props) {
  const { bytes, marks, sample } = doc;
  const [page, setPage] = useState(doc.page);
  const edit = doc.status === "Draft";
  const [reader, setReader] = useState<Reader>();
  const [dim, setDim] = useState({ width: 560, height: 704 });
  const [zoom, setZoom] = useState(1);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [panel, setPanel] = useState<Panel | null>(
    sample && edit ? (doc.monthly ? "notice" : "income") : null,
  );
  const [tool, setTool] = useState<Tool | null>(null);
  const [pick, setPick] = useState<Pick>();
  const [selection, select] = useState<number | null>(null);
  const [shift, setShift] = useState<Mark>();
  const [amount, setAmount] = useState(doc.monthly?.replace(/[$,]/g, "") || "");
  const [review, setReview] = useState(false);
  const [keep, setKeep] = useState(doc.keep);
  const [confirmed, confirm] = useState(false);
  const drag = useRef<{
    mark: Mark;
    x: number;
    y: number;
    index: number;
  } | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const side = useRef<HTMLElement>(null);
  const sheets = useRef<HTMLDivElement>(null);
  // A field chosen from the list may be below the fold or on another page.
  useEffect(() => {
    if (loaded && selection !== null)
      paper.current
        ?.querySelector(".mark.selected")
        ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [selection, loaded]);
  const signatures = marks.filter((m) => m.kind === "signature");
  const openSpots = doc.spots.filter(
    (slot) => !marks.some((m) => touched(slot, m)),
  );
  const selected = selection === null ? null : marks[selection];
  const change = (patch: Partial<DocumentItem>) =>
    commit({ ...doc, page, ...patch, updated: Date.now() });
  function clear() {
    select(null);
    setTool(null);
    setPanel(null);
    setPick(undefined);
    setShift(undefined);
    drag.current = null;
  }
  function focusSide(next: Panel) {
    clear();
    setPanel(next);
    requestAnimationFrame(() =>
      side.current?.scrollIntoView({ block: "nearest" }),
    );
  }
  function showPage(n: number) {
    clear();
    if (n !== page) {
      setLoaded(false);
      setPage(n);
      sheets.current?.scrollTo(0, 0);
    }
  }
  function choose(kind: Tool) {
    clear();
    if (tool !== kind) {
      setTool(kind);
      sheets.current?.scrollIntoView({ block: "nearest" });
    }
  }
  useEffect(() => {
    let stale = false;
    let resource: Reader | undefined;
    setLoaded(false);
    setReader(undefined);
    setError("");
    openPdf(bytes)
      .then((r) => {
        if (stale) {
          r.dispose();
          return;
        }
        resource = r;
        setReader(r);
      })
      .catch((e) => {
        if (!stale) setError(e.message);
      });
    return () => {
      stale = true;
      resource?.dispose();
    };
  }, [bytes]);
  useEffect(() => {
    if (!reader || !canvas.current) return;
    let stale = false;
    const node = canvas.current;
    reader
      .size(page)
      .then(async (size) => {
        if (stale) return;
        setDim(size);
        const width = Math.round(
          Math.min(
            2600,
            Math.sqrt((9e6 * size.width) / size.height),
            Math.max(1300, 1300 * zoom),
          ),
        );
        await reader.render(page, node, width);
        if (!stale) setLoaded(true);
      })
      .catch(() => {
        if (!stale)
          setError("This page couldn’t be displayed. Try a different copy.");
      });
    return () => {
      stale = true;
    };
  }, [reader, page, zoom]);
  function addSpot(spot: Spot) {
    showPage(spot.page);
    setPick({ x: spot.x, y: spot.y, kind: "signature", spot });
  }
  function sign() {
    if (panel === "sign") clear();
    else if (openSpots.length) focusSide("sign");
    else choose("signature");
  }
  function place(png: string, ratio: number, textWidth?: number) {
    if (!pick || !loaded) return;
    const spot = pick.spot;
    const maxW = spot
      ? spot.width * (sample ? 0.68 : 0.96)
      : textWidth
        ? Math.min(0.85, textWidth / dim.width)
        : 0.27;
    const maxH = spot
      ? spot.height * 0.96
      : textWidth
        ? 18 / dim.height
        : 0.115;
    const width = Math.min(maxW, (maxH * ratio * dim.height) / dim.width);
    const height = (width * dim.width) / ratio / dim.height;
    const x = bound(
      spot
        ? spot.x + (spot.width - width) / 2
        : pick.x - (textWidth ? 0 : width / 2),
      0,
      1 - width,
    );
    const y = bound(
      spot ? spot.y + spot.height - height : pick.y - height / 2,
      0,
      1 - height,
    );
    const mark = {
      page: spot?.page ?? page,
      kind: pick.kind,
      x,
      y,
      width,
      height,
      png,
    };
    clear();
    select(marks.length);
    void change({
      marks: [...marks, mark],
      date: sample && mark.kind === "signature" ? today() : doc.date,
    });
  }
  function updateMark(index: number, next: Mark | null) {
    const updated = marks.flatMap((m, i) =>
      i === index ? (next ? [next] : []) : [m],
    );
    void change({
      marks: updated,
      date: updated.some((m) => m.kind === "signature") ? doc.date : undefined,
    });
  }
  function move(e: PointerEvent<HTMLButtonElement>) {
    const start = drag.current;
    if (
      !start ||
      !paper.current ||
      !e.currentTarget.hasPointerCapture(e.pointerId)
    )
      return;
    const { width, height } = paper.current.getBoundingClientRect();
    const m = start.mark;
    const next = {
      ...m,
      x: bound(m.x + (e.clientX - start.x) / width, 0, 1 - m.width),
      y: bound(m.y + (e.clientY - start.y) / height, 0, 1 - m.height),
    };
    if (e.type === "pointermove") setShift(next);
    else {
      drag.current = null;
      setShift(undefined);
      updateMark(start.index, next);
    }
  }
  function resize(factor: number) {
    if (!selected || selection === null) return;
    const m = selected;
    const scale = Math.min(
      1 / m.width,
      1 / m.height,
      Math.max(0.004 / m.width, factor),
    );
    const w = m.width * scale,
      h = m.height * scale;
    updateMark(selection, {
      ...m,
      width: w,
      height: h,
      x: bound(m.x, 0, 1 - w),
      y: bound(m.y + m.height - h, 0, 1 - h),
    });
  }
  async function income(value: string, manual: boolean) {
    setBusy(true);
    try {
      const bytes = await samplePdf(value);
      await change({
        monthly: value,
        manual,
        bytes,
        date: undefined,
        marks: marks.filter((m) => m.kind !== "signature"),
      });
      setAmount(value.replace(/[$,]/g, ""));
      focusSide("notice");
    } finally {
      setBusy(false);
    }
  }
  async function finish() {
    setBusy(true);
    setError("");
    try {
      const base = sample
        ? await samplePdf(doc.monthly || "", doc.date)
        : bytes;
      const exported = await savePdf(base, marks);
      const done: DocumentItem = {
        ...doc,
        page,
        bytes: exported,
        marks: [],
        spots: [],
        keep,
        status: signatures.length ? "Signed" : "Saved",
        updated: Date.now(),
      };
      if (await commit(done)) {
        setReview(false);
        clear();
        setZoom(1);
        sheets.current?.scrollTo(0, 0);
      } else {
        setReview(false);
      }
    } catch {
      setReview(false);
      setError("The copy couldn’t be made. Your original is unchanged.");
    } finally {
      setBusy(false);
    }
  }
  const label = selected?.kind === "signature" ? "signature" : "text";
  return (
    <main className={"editor" + (panel ? " split" : "")}>
      <div className="bar">
        <div className="paging">
          {reader && reader.count > 1 && (
            <button
              className="icon"
              disabled={page === 1}
              aria-label="Previous page"
              onClick={() => showPage(page - 1)}
            >
              <ChevronLeft />
            </button>
          )}
          <span>
            {page} / {reader?.count || "…"}
          </span>
          {reader && reader.count > 1 && (
            <button
              className="icon"
              disabled={page === reader.count}
              aria-label="Next page"
              onClick={() => showPage(page + 1)}
            >
              <ChevronRight />
            </button>
          )}
          <button
            aria-label="Zoom out"
            className="icon"
            disabled={zoom <= 1}
            onClick={() => setZoom((z) => z - 0.25)}
          >
            <Minus />
          </button>
          <button
            className="zoom"
            aria-label="Fit width"
            onClick={() => setZoom(1)}
          >
            {zoom * 100}%
          </button>
          <button
            aria-label="Zoom in"
            className="icon"
            disabled={zoom >= 2}
            onClick={() => setZoom((z) => z + 0.25)}
          >
            <Plus />
          </button>
        </div>
        {edit ? (
          <>
            <div className="tools">
              <button
                className="btn ghost"
                disabled={!loaded}
                aria-pressed={tool === "text"}
                onClick={() => choose("text")}
              >
                <Type />
                Text
              </button>
              <button
                className="btn ghost"
                disabled={!loaded}
                aria-pressed={tool === "signature" || panel === "sign"}
                onClick={sign}
              >
                <Ink />
                Sign
              </button>
            </div>
            <button
              className="btn primary"
              disabled={!loaded || busy}
              onClick={() => {
                clear();
                confirm(false);
                setReview(true);
              }}
            >
              Finish
            </button>
          </>
        ) : (
          <>
            <span className="status">
              <Check />
              {doc.status}
            </span>
            <button className="btn primary" onClick={() => download(doc)}>
              <Download />
              Download<span className="desktop-only"> PDF</span>
            </button>
          </>
        )}
      </div>
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      {edit && tool && (
        <div className="prompt" role="status">
          Tap the page where you want{" "}
          {tool === "text" ? "text" : "your signature"}.
          <button onClick={clear}>Cancel</button>
        </div>
      )}
      {edit && selected && selection !== null && (
        <div className="prompt mark-options">
          <span>Drag to move</span>
          <button
            aria-label={"Shrink " + label}
            className="icon"
            onClick={() => resize(0.85)}
          >
            <Minus />
          </button>
          <button
            aria-label={"Enlarge " + label}
            className="icon"
            onClick={() => resize(1.15)}
          >
            <Plus />
          </button>
          <button
            aria-label={"Remove " + label}
            className="icon"
            onClick={() => {
              updateMark(selection, null);
              clear();
            }}
          >
            <Trash2 />
          </button>
          <button onClick={clear}>Done</button>
        </div>
      )}
      <div className="work">
        <div className="sheets" ref={sheets}>
          <div
            className={"paper" + (tool ? " placing" : "")}
            ref={paper}
            style={{
              width: zoom * 100 + "%",
              maxWidth: (dim.width / dim.height) * 740 * zoom + "px",
              aspectRatio: dim.width + "/" + dim.height,
            }}
          >
            <canvas
              ref={canvas}
              aria-label={doc.name + ", page " + page}
              style={{ visibility: loaded ? "visible" : "hidden" }}
            />
            {!loaded && !error && (
              <span className="waiting">Opening page…</span>
            )}
            {edit && loaded && sample && !tool && (
              <>
                <button
                  className={
                    "field income" + (!doc.monthly ? " emptyfield" : "")
                  }
                  aria-label="Check monthly pay"
                  style={position(incomeSpot)}
                  onClick={() => focusSide("income")}
                >
                  {!doc.monthly && "Check income"}
                </button>
                <button
                  className="field notice-field"
                  aria-label="Explain written notice"
                  style={position(noticeSpot)}
                  onClick={() => focusSide("notice")}
                />
              </>
            )}
            {edit && loaded && doc.date && (
              <span className="sign-date">{doc.date}</span>
            )}
            {edit &&
              loaded &&
              !tool &&
              openSpots.map(
                (spot, i) =>
                  spot.page === page && (
                    <button
                      key={i}
                      className="field sign-field"
                      style={position(spot)}
                      title={spot.label}
                      aria-label={"Sign here: " + spot.label}
                      onClick={() => addSpot(spot)}
                    >
                      <Ink />
                      Sign here
                    </button>
                  ),
              )}
            {edit &&
              loaded &&
              marks.map(
                (m, i) =>
                  m.page === page && (
                    <button
                      type="button"
                      key={i}
                      aria-label={m.kind + " on page " + page}
                      className={"mark" + (i === selection ? " selected" : "")}
                      style={position(i === selection && shift ? shift : m)}
                      onPointerDown={(e) => {
                        if (e.button !== 0 || !e.isPrimary) return;
                        clear();
                        select(i);
                        e.currentTarget.setPointerCapture(e.pointerId);
                        drag.current = {
                          mark: m,
                          index: i,
                          x: e.clientX,
                          y: e.clientY,
                        };
                      }}
                      onClick={() => {
                        select(i);
                        setPanel(null);
                      }}
                      onPointerMove={move}
                      onPointerUp={move}
                      onPointerCancel={() => {
                        drag.current = null;
                        setShift(undefined);
                      }}
                      onKeyDown={(e) => {
                        const dx =
                            Number(e.key === "ArrowRight") -
                            Number(e.key === "ArrowLeft"),
                          dy =
                            Number(e.key === "ArrowDown") -
                            Number(e.key === "ArrowUp");
                        if (dx || dy) {
                          e.preventDefault();
                          select(i);
                          updateMark(i, {
                            ...m,
                            x: bound(m.x + dx * 0.005, 0, 1 - m.width),
                            y: bound(m.y + dy * 0.005, 0, 1 - m.height),
                          });
                        }
                      }}
                    >
                      <img draggable={false} alt="" src={m.png} />
                    </button>
                  ),
              )}
            {tool && (
              <button
                className="target"
                aria-label={"Place " + tool + " on this page"}
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  setPick({
                    kind: tool,
                    x: e.detail ? (e.clientX - r.left) / r.width : 0.5,
                    y: e.detail ? (e.clientY - r.top) / r.height : 0.5,
                  });
                }}
              />
            )}
          </div>
        </div>
        {panel && edit && (
          <aside className="side" ref={side}>
            <div className="modal-top">
              <h2>
                {panel === "income"
                  ? "Monthly base pay"
                  : panel === "notice"
                    ? "Written notice"
                    : "Add a signature"}
              </h2>
              <button className="icon" onClick={clear} aria-label="Close panel">
                <X />
              </button>
            </div>
            {panel === "income" ? (
              <>
                <p>
                  Use the base salary before deductions. The bonus is separate.
                </p>
                <details open>
                  <summary>Employment letter · Page 1</summary>
                  <blockquote>
                    “Alex Morgan’s annual base salary is CAD $72,000. A
                    discretionary bonus may be paid separately.”
                  </blockquote>
                </details>
                <p className="formula">
                  $72,000 ÷ 12 = <b>$6,000</b> per month
                </p>
                {!!signatures.length && (
                  <p role="note">
                    Changing income removes your signature so you can confirm
                    the revised form.
                  </p>
                )}
                <button
                  className="btn primary"
                  disabled={busy}
                  onClick={() => income("$6,000", false)}
                >
                  Use $6,000
                </button>
                <form
                  className="manual"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (amount)
                      void income(
                        "$" +
                          Number(amount).toLocaleString("en-CA", {
                            maximumFractionDigits: 2,
                          }),
                        true,
                      );
                  }}
                >
                  <label htmlFor="monthly">Or enter your own amount</label>
                  <div>
                    <input
                      className="entry"
                      required
                      id="monthly"
                      type="number"
                      placeholder="CAD"
                      min="0"
                      max="99999999"
                      step="0.01"
                      inputMode="decimal"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                    />
                    <button className="btn subtle" disabled={!amount || busy}>
                      Use amount
                    </button>
                  </div>
                </form>
              </>
            ) : panel === "notice" ? (
              <>
                <p>
                  The landlord must receive your notice at least 60 days before
                  the term ends. Posting it on the deadline could be too late.
                </p>
                <p>
                  The clause doesn’t say whether email counts. Check how the
                  landlord confirms receipt.
                </p>
                <button
                  className="btn primary"
                  onClick={() => focusSide("sign")}
                >
                  Review signature <ArrowRight />
                </button>
              </>
            ) : (
              <>
                <p>
                  {sample
                    ? "Read the declaration at the bottom of the page before signing. Use a fictional name for this sample."
                    : "Choose a field that belongs to you. A visible signature does not provide a signing certificate."}
                </p>
                {openSpots.map((s, i) => (
                  <button
                    key={i}
                    className="spot-row"
                    onClick={() => addSpot(s)}
                  >
                    <Ink />
                    <span>
                      {s.label}
                      <small>Page {s.page}</small>
                    </span>
                    <ChevronRight />
                  </button>
                ))}
                <button
                  className="btn subtle"
                  onClick={() => choose("signature")}
                >
                  Choose another spot
                </button>
              </>
            )}
          </aside>
        )}
      </div>
      {loaded && pick?.kind === "signature" && (
        <Signature
          location={
            (pick.spot?.label || "Selected position") +
            " · Page " +
            (pick.spot?.page || page)
          }
          onApply={place}
          onCancel={() => setPick(undefined)}
        />
      )}
      {pick?.kind === "text" && (
        <TextInput apply={place} close={() => setPick(undefined)} />
      )}
      {review && (
        <Modal
          title="Save a copy"
          close={() => {
            if (!busy) setReview(false);
          }}
        >
          <div className="file-info">
            <FileText />
            <div>
              <b>{doc.name}</b>
              <small>
                {reader?.count} {reader?.count === 1 ? "page" : "pages"} ·{" "}
                {signatures.length
                  ? signatures.length +
                    " signature" +
                    (signatures.length === 1 ? "" : "s")
                  : "Unsigned"}
              </small>
            </div>
          </div>
          {sample && !doc.monthly && <p>Monthly pay is blank.</p>}
          {sample && doc.monthly && (
            <p>
              Monthly pay · {doc.monthly} ·{" "}
              {doc.manual ? "Entered by you" : "Employment letter, page 1"}
            </p>
          )}
          {openSpots.length > 0 && (
            <p>
              {openSpots.length} signature{" "}
              {openSpots.length === 1 ? "field is" : "fields are"} still blank.
              Check whether any belong to you.
            </p>
          )}
          <p>This saves a separate PDF. Nothing is sent or submitted.</p>
          {!!signatures.length && (
            <label className="check">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => confirm(e.target.checked)}
              />
              I’ve checked my signature placement and want it on this copy.
            </label>
          )}
          <label className="check">
            <input
              type="checkbox"
              checked={keep}
              onChange={(e) => setKeep(e.target.checked)}
            />
            Keep this copy in Home on this device
          </label>
          <p className="hint">
            {keep
              ? "Anyone using this browser profile could see it."
              : "The copy stays in this tab until reload. Download it to keep it."}
          </p>
          <div className="actions">
            <button
              className="btn ghost"
              disabled={busy}
              onClick={() => setReview(false)}
            >
              Back
            </button>
            <button
              className="btn primary"
              disabled={busy || (!!signatures.length && !confirmed)}
              onClick={finish}
            >
              {busy
                ? "Saving…"
                : signatures.length
                  ? "Save signed copy"
                  : "Save copy"}
            </button>
          </div>
        </Modal>
      )}
    </main>
  );
}
