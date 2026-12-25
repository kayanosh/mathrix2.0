/**
 * Photos of a student's working in an online exam, kept in this browser until
 * the paper is sat again (IndexedDB: they are too big for localStorage), and
 * made small enough to send for marking. Browser only.
 */
import { compressImageDataUrl, fileToDataUrl, isPdfFile, pdfFileToImageDataUrls, MAX_IMAGE_BYTES, MAX_PDF_BYTES } from "@/lib/file-input";
import type { ExamPhotos } from "@/lib/alevel/exam-marking";

const DB = "mathrix-alevel-exams";
const STORE = "photos";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T | null> {
  try {
    const db = await open();
    return await new Promise<T | null>((resolve) => {
      const tx = db.transaction(STORE, mode);
      const req = work(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = tx.onabort = () => resolve(null);
    }).finally(() => db.close());
  } catch {
    return null; // Storage blocked: photos last this visit.
  }
}

export async function loadPhotos(paper: string): Promise<ExamPhotos> {
  const saved = await run<ExamPhotos | undefined>("readonly", (s) => s.get(paper));
  return saved && typeof saved === "object" ? saved : {};
}

export const savePhotos = (paper: string, photos: ExamPhotos) => run("readwrite", (s) => s.put(photos, paper));
export const clearPhotos = (paper: string) => run("readwrite", (s) => s.delete(paper));

/** Sizes to try, best first: the first small enough to send is kept. */
const SIZES: Array<[maxDim: number, quality: number]> = [
  [1700, 0.75],
  [1500, 0.7],
  [1300, 0.6],
  [1100, 0.55],
  [1000, 0.45],
];

async function shrink(dataUrl: string, maxChars: number): Promise<string | null> {
  let small = "";
  for (const [maxDim, quality] of SIZES) {
    small = await compressImageDataUrl(dataUrl, maxDim, quality);
    if (!small.startsWith("data:image/jpeg")) return null; // A kind of image this browser can't open.
    if (small.length <= maxChars) return small;
  }
  return small;
}

/** Photos (or a scanned PDF's pages) ready to send, at most `max`, and why any was left out. */
export async function readPhotos(files: File[], max: number, maxChars: number): Promise<{ photos: string[]; problem: string | null }> {
  const photos: string[] = [];
  let problem: string | null = null;
  for (const file of files) {
    if (photos.length >= max) {
      problem = "Some were left out: that's the most you can add here.";
      break;
    }
    try {
      if (file.size > (isPdfFile(file) ? MAX_PDF_BYTES : MAX_IMAGE_BYTES * 2)) {
        problem = `${file.name} is too big.`;
        continue;
      }
      const pdf = isPdfFile(file) ? await pdfFileToImageDataUrls(file, { maxPages: max - photos.length }) : null;
      if (pdf && pdf.pageCount > pdf.dataUrls.length) problem = "Some pages were left out: that's the most you can add here.";
      for (const url of pdf?.dataUrls ?? [await fileToDataUrl(file)]) {
        const small = await shrink(url, maxChars);
        if (small) photos.push(small);
        else problem = `${file.name} couldn't be opened. Try a JPEG or PNG photo, or a PDF.`;
      }
    } catch {
      problem = `${file.name} couldn't be opened. Try a JPEG or PNG photo, or a PDF.`;
    }
  }
  return { photos, problem };
}
