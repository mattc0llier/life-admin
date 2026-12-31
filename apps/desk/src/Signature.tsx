import { useEffect, useLayoutEffect, useRef, useState } from "react";
import "./signature.css";

type Props = {
  onCancel: () => void;
  onApply: (png: string, aspect: number) => void;
  location: string;
};

// Keep the preview background and instructions out of the exported signature.
function crop(canvas: HTMLCanvasElement) {
  const { width, height } = canvas;
  const pixels = canvas
    .getContext("2d")!
    .getImageData(0, 0, width, height).data;
  let left = width,
    top = height,
    right = -1,
    bottom = -1;
  for (let i = 3; i < pixels.length; i += 4) {
    if (!pixels[i]) continue;
    const x = (i >> 2) % width,
      y = Math.floor((i >> 2) / width);
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x);
    bottom = Math.max(bottom, y);
  }
  if (right < 0) return;

  const result = document.createElement("canvas");
  const pad = 12;
  result.width = right - left + 1 + pad * 2;
  result.height = bottom - top + 1 + pad * 2;
  result.getContext("2d")!.drawImage(canvas, pad - left, pad - top);
  return result;
}

export function Signature({ onCancel, onApply, location }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const drawing = useRef<HTMLCanvasElement>(null);
  const preview = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState("Draw");
  const [name, setName] = useState("");
  const [hasInk, setHasInk] = useState(false);
  const typed = mode === "Type";
  const ready = typed ? Boolean(name.trim()) : hasInk;

  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);

  useLayoutEffect(() => {
    const { width, height } = preview.current!;
    const ctx = preview.current!.getContext("2d")!;
    ctx.clearRect(0, 0, width, height);
    ctx.font = "italic 158px Georgia, 'Times New Roman', serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(name.trim(), width / 2, height / 2, width - 96);
  }, [name]);

  function clear() {
    if (typed) {
      setName("");
      return;
    }
    const pad = drawing.current!;
    pad.getContext("2d")!.clearRect(0, 0, pad.width, pad.height);
    setHasInk(false);
  }

  function stroke(e: React.PointerEvent<HTMLCanvasElement>) {
    const pad = e.currentTarget;
    const start = e.type === "pointerdown";
    if (
      !e.isPrimary ||
      (start ? e.button !== 0 : !pad.hasPointerCapture(e.pointerId))
    )
      return;
    const box = pad.getBoundingClientRect();
    const x = ((e.clientX - box.left) * pad.width) / box.width;
    const y = ((e.clientY - box.top) * pad.height) / box.height;
    const ctx = pad.getContext("2d")!;
    if (start) {
      pad.setPointerCapture(e.pointerId);
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
    } else {
      ctx.lineTo(x, y);
      ctx.stroke();
      setHasInk(true);
    }
    // Draw only the newest segment so a long stroke stays responsive.
    ctx.beginPath();
    ctx.moveTo(x, y);
  }

  function apply() {
    const mark = crop((typed ? preview : drawing).current!);
    if (mark) onApply(mark.toDataURL("image/png"), mark.width / mark.height);
  }

  return (
    <dialog
      ref={dialog}
      className="sig-dialog"
      aria-labelledby="sig-heading"
      aria-describedby="sig-location sig-note"
      onCancel={onCancel}
    >
      <h2 id="sig-heading">Add signature</h2>
      <p id="sig-location">{location}</p>
      <div className="sig-tools">
        <div
          className="sig-switch"
          role="radiogroup"
          aria-label="Signature method"
        >
          {["Draw", "Type"].map((choice) => (
            <label key={choice}>
              <input
                type="radio"
                name="signature-method"
                checked={mode === choice}
                onChange={() => setMode(choice)}
              />
              <span>{choice}</span>
            </label>
          ))}
        </div>
        <button type="button" disabled={!ready} onClick={clear}>
          Clear
        </button>
      </div>
      {typed && (
        <input
          className="sig-name"
          type="text"
          aria-label="Name for signature"
          autoComplete="off"
          spellCheck={false}
          placeholder="Type your name"
          maxLength={80}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      )}
      <div className="sig-surface">
        <canvas
          ref={drawing}
          hidden={typed}
          width="1152"
          height="396"
          aria-label="Draw your signature with a finger, pen or mouse"
          onPointerDown={stroke}
          onPointerMove={stroke}
        />
        <canvas
          ref={preview}
          hidden={!typed}
          width="1152"
          height="396"
          aria-label="Typed signature preview"
        />
        {!ready && <span>{typed ? "Signature preview" : "Draw here"}</span>}
      </div>
      <p id="sig-note">This places a visible signature on the PDF copy.</p>
      <div className="sig-actions">
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" disabled={!ready} onClick={apply}>
          Place signature
        </button>
      </div>
    </dialog>
  );
}
