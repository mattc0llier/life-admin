import type { Mark, Spot } from "./pdf";

export type DocumentItem = {
  id: string;
  name: string;
  bytes: Uint8Array;
  sample: boolean;
  status: "Draft" | "Saved" | "Signed";
  page: number;
  updated: number;
  keep: boolean;
  marks: Mark[];
  spots: Spot[];
  monthly?: string;
  manual?: boolean;
  date?: string;
};

const cap = 20 * 1024 * 1024;
export const sizeError = "Choose a document under 20 MB.";
function safeName(name: string) {
  return (
    name
      .replace(/[\\/:*?"<>|\u0000-\u001F]/g, "_")
      .slice(0, 130)
      .replace(/\.(png|jpeg|jpg|pdf)$/i, "") + ".pdf"
  );
}
export async function readLink(raw: string, signal: AbortSignal) {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new Error("Paste a full link starting with https://.");
  }
  if (url.protocol !== "https:" || url.username || url.password)
    throw new Error("Use an HTTPS link without a username or password.");
  const unavailable =
    "This site doesn’t allow the document to open here. Download it and choose Upload file.";
  let response: Response;
  try {
    response = await fetch(url, {
      signal,
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
  } catch {
    throw new Error(unavailable);
  }
  if (!response.ok || !response.body) throw new Error(unavailable);
  if (Number(response.headers.get("content-length")) > cap) {
    await response.body.cancel();
    throw new Error(sizeError);
  }
  const stream = response.body.getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let length = 0;
  while (true) {
    const { value, done } = await stream.read();
    if (done) break;
    length += value.byteLength;
    if (length > cap) {
      await stream.cancel();
      throw new Error(sizeError);
    }
    chunks.push(value as Uint8Array<ArrayBuffer>);
  }
  const path = url.pathname.split("/").pop() || "Document";
  let name = path;
  try {
    name = decodeURIComponent(path);
  } catch {
    /* Some servers use a literal % in a file name. */
  }
  return new File(chunks, name);
}

export async function prepare(file: File) {
  if (file.size > cap) throw new Error(sizeError);
  const data = new Uint8Array(await file.arrayBuffer());
  const name = safeName(file.name);
  if (new TextDecoder().decode(data.subarray(0, 1024)).includes("%PDF-"))
    return { name, bytes: data };
  const png =
    data[0] === 137 && data[1] === 80 && data[2] === 78 && data[3] === 71;
  const jpeg = data[0] === 255 && data[1] === 216 && data[2] === 255;
  if (!png && !jpeg)
    throw new Error("Choose a PDF, JPG or PNG file, or a direct link to one.");
  try {
    const image = await createImageBitmap(file);
    if (
      !image.width ||
      !image.height ||
      image.width * image.height > 50_000_000
    ) {
      image.close();
      throw new Error();
    }
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 3200 / Math.max(image.width, image.height));
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();
    const { PDFDocument } = await import("pdf-lib");
    const pdf = await PDFDocument.create();
    const pic = await pdf.embedJpg(canvas.toDataURL("image/jpeg", 0.95));
    const size = pic.scale(840 / Math.max(pic.width, pic.height));
    pdf
      .addPage([size.width, size.height])
      .drawImage(pic, { ...size, x: 0, y: 0 });
    return { name, bytes: await pdf.save() };
  } catch {
    throw new Error("Couldn’t read that image. Try a smaller JPG or PNG.");
  }
}

export function download(item: DocumentItem) {
  const blob = new Blob([new Uint8Array(item.bytes)], {
    type: "application/pdf",
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download =
    item.name.replace(/\.pdf$/i, "") +
    (item.status === "Signed" ? "-signed" : "-copy") +
    ".pdf";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}

// The only persisted data is a document the user explicitly chose to keep.
function store<T>(
  mode: IDBTransactionMode,
  request: (table: IDBObjectStore) => IDBRequest<T>,
) {
  return new Promise<T>((resolve, reject) => {
    const open = indexedDB.open("life-admin-desk", 1);
    open.onupgradeneeded = () =>
      open.result.createObjectStore("documents", { keyPath: "id" });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction("documents", mode);
      const result = request(tx.objectStore("documents"));
      tx.oncomplete = () => {
        db.close();
        resolve(result.result);
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}
export const listStored = (): Promise<DocumentItem[]> =>
  store("readonly", (table) => table.getAll());
export const persist = (item: DocumentItem) =>
  store("readwrite", (table) => table.put(item));
export const forget = (id: string) =>
  store("readwrite", (table) => table.delete(id));
