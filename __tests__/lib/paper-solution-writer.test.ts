/**
 * @jest-environment node
 */
jest.mock("@/lib/supabase/admin", () => ({ supabaseAdmin: {} }));

import { SOL_MODEL } from "@/lib/ai-models";
import { writerModel } from "@/lib/paper-solution-writing";

describe("who writes a past paper's worked solutions", () => {
  const before = process.env.PAPER_WRITER_MODEL;
  afterEach(() => {
    if (before === undefined) delete process.env.PAPER_WRITER_MODEL;
    else process.env.PAPER_WRITER_MODEL = before;
  });
  it("is Sol unless a Gemini model is named", () => {
    delete process.env.PAPER_WRITER_MODEL;
    expect(writerModel()).toBe(SOL_MODEL);
    process.env.PAPER_WRITER_MODEL = "gemini-3.8-flash";
    expect(writerModel()).toBe("gemini-3.8-flash");
  });
});
