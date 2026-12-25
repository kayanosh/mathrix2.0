/**
 * The exam boards as they appear in addresses (/a-level/mock/edexcel/1). On
 * their own, so a page that only needs the names doesn't carry the mock papers.
 */
import type { ALevelBoard } from "@/lib/alevel/syllabus";

export type BoardSlug = "aqa" | "edexcel" | "ocr-a" | "ocr-b-mei";
export const BOARD_SLUGS: Record<BoardSlug, ALevelBoard> = { aqa: "AQA", edexcel: "Edexcel", "ocr-a": "OCR A", "ocr-b-mei": "OCR B (MEI)" };
