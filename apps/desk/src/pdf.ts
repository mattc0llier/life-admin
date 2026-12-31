import {
  concatTransformationMatrix,
  drawObject,
  PDFArray,
  PDFNumber,
  PDFStream,
  popGraphicsState,
  pushGraphicsState,
  degrees,
  EncryptedPDFError,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFNull,
  type PDFPage,
} from "pdf-lib";
import {
  getDocument,
  GlobalWorkerOptions,
  Util,
} from "pdfjs-dist/legacy/build/pdf.mjs";
import workerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";

GlobalWorkerOptions.workerSrc = workerUrl;

// All positions are fractions of the visible, rotated page, measured from its top left.
interface Position {
  page: number; // one-based
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Mark extends Position {
  png: string;
  kind: "signature" | "text";
}

export interface Spot extends Position {
  label: string;
}

export interface Reader {
  count: number;
  size(page: number): Promise<{ width: number; height: number }>;
  render(
    page: number,
    canvas: HTMLCanvasElement,
    pixelWidth: number,
  ): Promise<void>;
  spots(): Promise<Spot[]>;
  dispose(): void;
}

const encrypted =
  "This PDF is password protected or encrypted. Open an unprotected copy.";
const signed =
  "This PDF contains a digital signature. Use an unsigned copy to preserve the original signature.";
const name = PDFName.of;
const renders = new WeakMap<HTMLCanvasElement, { cancel?: () => void }>();

// Check again on export. Never call getForm(), which can remove XFA data.
async function editable(bytes: Uint8Array): Promise<PDFDocument> {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false }).catch(
    (error) => {
      // pdf-lib's transpiled error can have the ordinary Error prototype.
      if (
        error instanceof EncryptedPDFError ||
        error?.message === new EncryptedPDFError().message
      ) {
        throw new Error(encrypted);
      }
      throw new Error(
        "Could not read this PDF. Try a complete, undamaged PDF file.",
      );
    },
  );
  const form = doc.catalog.lookup(name("AcroForm"));
  if (form instanceof PDFDict && form.has(name("XFA"))) {
    throw new Error(
      "This is an XFA form. Please use its original form viewer.",
    );
  }
  const permissions = doc.catalog.lookup(name("Perms"));
  if (permissions instanceof PDFDict && permissions.has(name("DocMDP"))) {
    throw new Error(signed);
  }
  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFDict)) continue;
    const type = obj.lookup(name("Type"));
    const value = obj.lookup(name("V"));
    if (
      type === name("Sig") ||
      type === name("DocTimeStamp") ||
      obj.has(name("ByteRange")) ||
      (obj.lookup(name("FT")) === name("Sig") && value && value !== PDFNull) ||
      (value instanceof PDFDict && value.has(name("ByteRange")))
    ) {
      throw new Error(signed);
    }
  }
  return doc;
}

export async function openPdf(bytes: Uint8Array): Promise<Reader> {
  await editable(bytes);
  const assets = new URL(import.meta.env.BASE_URL + "pdfjs/", document.baseURI)
    .href;
  const loading = getDocument({
    // PDF.js transfers ownership of its data buffer to the local worker.
    data: new Uint8Array(bytes),
    enableXfa: false,
    cMapUrl: assets + "cmaps/",
    standardFontDataUrl: assets + "standard_fonts/",
    wasmUrl: assets + "wasm/",
    iccUrl: assets + "iccs/",
  });
  const pdf = await loading.promise.catch(async (error) => {
    await loading.destroy();
    if (error?.name === "PasswordException") throw new Error(encrypted);
    throw new Error("Could not display this PDF. Try another copy.");
  });

  let disposed = false;
  return {
    count: pdf.numPages,
    async size(page) {
      const { width, height } = (await pdf.getPage(page)).getViewport({
        scale: 1,
      });
      return { width, height };
    },
    async render(page, canvas, pixelWidth) {
      // Only the latest page/zoom request can draw into a reused canvas.
      renders.get(canvas)?.cancel?.();
      const request: { cancel?: () => void } = {};
      renders.set(canvas, request);
      try {
        const sheet = await pdf.getPage(page);
        if (disposed || renders.get(canvas) !== request) return;
        const scale = pixelWidth / sheet.getViewport({ scale: 1 }).width;
        const viewport = sheet.getViewport({ scale });
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const task = sheet.render({ canvas, viewport });
        request.cancel = () => task.cancel();
        await task.promise;
      } catch (error) {
        if (!disposed && renders.get(canvas) === request) throw error;
      } finally {
        if (renders.get(canvas) === request) renders.delete(canvas);
      }
    },
    async spots() {
      const found: Spot[] = [];
      for (let page = 1; page <= pdf.numPages; page++) {
        const sheet = await pdf.getPage(page);
        const view = sheet.getViewport({ scale: 1 });
        for (const item of await sheet.getAnnotations()) {
          if (
            item.fieldType !== "Sig" ||
            item.fieldValue ||
            item.hidden ||
            item.noView ||
            !item.rect
          )
            continue;
          const [a, b, c, d] = view.convertToViewportRectangle(item.rect);
          const x = Math.max(0, Math.min(a, c) / view.width);
          const y = Math.max(0, Math.min(b, d) / view.height);
          const width = Math.min(1, Math.max(a, c) / view.width) - x;
          const height = Math.min(1, Math.max(b, d) / view.height) - y;
          if (width > 0 && height > 0) {
            found.push({
              page,
              x,
              y,
              width,
              height,
              label: item.alternativeText || item.fieldName || "Signature",
            });
          }
        }
      }
      return found;
    },
    dispose() {
      disposed = true;
      void loading.destroy();
    },
  };
}

// PDF coordinates start at the bottom left. The image origin must follow
// the mark's displayed bottom-left corner through the inverse page rotation.
function pageFrame(page: PDFPage) {
  const media = page.getMediaBox();
  const crop = page.getCropBox();
  const x0 = Math.max(media.x, crop.x);
  const y0 = Math.max(media.y, crop.y);
  const x1 = Math.min(media.x + media.width, crop.x + crop.width);
  const y1 = Math.min(media.y + media.height, crop.y + crop.height);
  const box =
    x1 > x0 && y1 > y0
      ? { x: x0, y: y0, width: x1 - x0, height: y1 - y0 }
      : media;
  const rotation = page.getRotation().angle;
  const angle = rotation % 90 ? 0 : ((rotation % 360) + 360) % 360;
  function point(u: number, v: number) {
    const [x, y] =
      angle === 90
        ? [v, u]
        : angle === 180
          ? [1 - u, v]
          : angle === 270
            ? [1 - v, 1 - u]
            : [u, 1 - v];
    return { x: box.x + x * box.width, y: box.y + y * box.height };
  }
  const sideways = angle === 90 || angle === 270;
  return {
    point,
    placement: (mark: Mark) => ({
      ...point(mark.x, mark.y + mark.height),
      width: mark.width * (sideways ? box.height : box.width),
      height: mark.height * (sideways ? box.width : box.height),
      rotate: degrees(angle),
    }),
  };
}

function numbers(dict: PDFDict, key: string, count: number) {
  const array = dict.lookup(name(key));
  if (!(array instanceof PDFArray) || array.size() !== count) return;
  return Array.from({ length: count }, (_, i) =>
    array.lookup(i, PDFNumber).asNumber(),
  );
}

// Reuse the widget's normal appearance as a page XObject, positioned just as
// the viewer positioned it. The form's own Matrix is applied by drawObject.
function paintAppearance(
  page: PDFPage,
  widget: PDFDict,
  [left, bottom, right, top]: number[],
) {
  const normal = widget.lookupMaybe(name("AP"), PDFDict)?.lookup(name("N"));
  const state = widget.lookup(name("AS"));
  const stream =
    normal instanceof PDFDict && state instanceof PDFName
      ? normal.lookup(state)
      : normal;
  if (!(stream instanceof PDFStream)) return;
  const bbox = numbers(stream.dict, "BBox", 4);
  if (!bbox) return;
  const matrix = numbers(stream.dict, "Matrix", 6) ?? [1, 0, 0, 1, 0, 0];
  const bounds = [Infinity, Infinity, -Infinity, -Infinity];
  Util.axialAlignedBoundingBox(bbox, matrix, bounds);
  const [x0, y0, x1, y1] = bounds;
  if (x1 <= x0 || y1 <= y0) return;
  const sx = (right - left) / (x1 - x0),
    sy = (top - bottom) / (y1 - y0);
  const ref =
    page.doc.context.getObjectRef(stream) ?? page.doc.context.register(stream);
  const key = page.node.newXObject("SignatureBox", ref);
  page.pushOperators(
    pushGraphicsState(),
    concatTransformationMatrix(sx, 0, 0, sy, left - sx * x0, bottom - sy * y0),
    drawObject(key),
    popGraphicsState(),
  );
}

// Viewer annotations paint over page content. Flatten only the visible empty
// signature widgets the user actually signed, never the entire AcroForm.
function flattenSignedWidgets(
  page: PDFPage,
  centers: { x: number; y: number }[],
) {
  const annots = page.node.Annots();
  if (!annots || !centers.length) return;
  const form = page.doc.catalog.lookupMaybe(name("AcroForm"), PDFDict);
  for (let i = 0; i < annots.size(); i++) {
    const widget = annots.lookup(i);
    if (
      !(widget instanceof PDFDict) ||
      widget.lookup(name("Subtype")) !== name("Widget")
    )
      continue;
    const flags = widget.lookupMaybe(name("F"), PDFNumber)?.asNumber() ?? 0;
    if (flags & (2 | 32)) continue; // Hidden or NoView
    const rect = numbers(widget, "Rect", 4);
    if (!rect) continue;
    const bounds = Util.normalizeRect(rect);
    const [left, bottom, right, top] = bounds;
    if (
      right <= left ||
      top <= bottom ||
      !centers.some(
        ({ x, y }) => x >= left && x <= right && y >= bottom && y <= top,
      )
    )
      continue;

    // A widget can inherit its type and value from a parent field.
    const chain: PDFDict[] = [];
    let node: PDFDict | undefined = widget;
    while (node && !chain.includes(node)) {
      chain.push(node);
      node = node.lookupMaybe(name("Parent"), PDFDict);
    }
    if (
      chain.find((field) => field.has(name("FT")))?.lookup(name("FT")) !==
      name("Sig")
    )
      continue;
    for (const field of chain) {
      const value = field.lookup(name("V"));
      if (value && value !== PDFNull) throw new Error(signed);
    }
    paintAppearance(page, widget, bounds);
    annots.remove(i--);
    // Prune only empty ancestors. A sibling can be on a different page.
    for (const [index, child] of chain.entries()) {
      const parent = chain[index + 1];
      const siblings = parent
        ? parent.lookup(name("Kids"))
        : form?.lookup(name("Fields"));
      if (!(siblings instanceof PDFArray)) break;
      const j = siblings
        .asArray()
        .findIndex((_, k) => siblings.lookup(k) === child);
      if (j < 0) break;
      siblings.remove(j);
      if (siblings.size()) break;
    }
  }
}

export async function savePdf(
  bytes: Uint8Array,
  marks: Mark[],
): Promise<Uint8Array> {
  const doc = await editable(bytes);
  if (!marks.length) return new Uint8Array(bytes);
  const pages = new Map<number, Mark[]>();
  for (const mark of marks) {
    const { page, x, y, width, height } = mark;
    if (
      !Number.isInteger(page) ||
      page < 1 ||
      page > doc.getPageCount() ||
      ![x, y, width, height].every(Number.isFinite) ||
      x < 0 ||
      y < 0 ||
      width <= 0 ||
      height <= 0 ||
      x + width > 1.000001 ||
      y + height > 1.000001
    ) {
      throw new Error("Keep each mark fully inside its page before saving.");
    }
    if (!pages.has(page)) pages.set(page, []);
    pages.get(page)!.push(mark);
  }
  for (const [number, entries] of pages) {
    const sheet = doc.getPage(number - 1);
    const frame = pageFrame(sheet);
    const centers = entries
      .filter((mark) => mark.kind === "signature")
      .map((mark) =>
        frame.point(mark.x + mark.width / 2, mark.y + mark.height / 2),
      );
    flattenSignedWidgets(sheet, centers);
    for (const mark of entries) {
      sheet.drawImage(await doc.embedPng(mark.png), frame.placement(mark));
    }
  }
  return doc.save({ updateFieldAppearances: false });
}
