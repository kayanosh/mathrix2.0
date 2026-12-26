/** A finished exam reaches the student's account: once, however many times it takes, and nobody else's. */
import type { ExamAttempt } from "@/lib/alevel/exam-attempts";
import type { AnswerForRecord } from "@/lib/learning-client";

// ── A stand-in for the database, and for who is signed in ──────────────────
type Row = Record<string, unknown>;
const db: Record<string, Row[]> = {};
let failOn: string | null = null;
let signedIn: string | null = "student-1";
const table = (name: string) => {
  const where: Array<[string, unknown]> = [];
  const query = {
    select: () => query,
    eq: (k: string, v: unknown) => (where.push([k, v]), query),
    limit: async () => ({ data: (db[name] ?? []).filter((r) => where.every(([k, v]) => r[k] === v)), error: null }),
    insert: async (rows: Row | Row[]) => {
      if (failOn === name) return { error: { code: "08006", message: "connection lost" } };
      (db[name] ??= []).push(...(Array.isArray(rows) ? rows : [rows]));
      return { error: null };
    },
  };
  return query;
};
jest.mock("@/lib/supabase/admin", () => ({ supabaseAdmin: { from: (n: string) => table(n) } }));
jest.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { getUser: async () => ({ data: { user: signedIn ? { id: signedIn } : null } }) } }) }));
jest.mock("@/lib/rate-limit", () => ({ allowRequest: () => true }));

import { NextRequest } from "next/server";
import { POST } from "@/app/api/alevel/exam-attempts/route";

const attempt: ExamAttempt = { kind: "topic", paper: "/a-level/exam/moments", title: "Moments", score: 5, total: 10, grade: "C", minutesUsed: 20, byTopic: [{ topic: "moments", score: 5, total: 10 }], at: "2026-12-19T10:00:00.000Z" };
const answers: AnswerForRecord[] = ["moments-e1", "moments-e2"].map((questionRef, i) => ({ topicKey: "alevel:moments", source: "alevel_practice", correct: i === 0, questionRef }));
const handle = (body: string) => POST(new NextRequest("http://localhost/api/alevel/exam-attempts", { method: "POST", body }));
const call = async (body: object) => {
  const res = await handle(JSON.stringify(body));
  return { status: res.status, ...((await res.json()) as object) };
};
const counts = () => [db.alevel_exam_attempts?.length ?? 0, db.learning_events?.length ?? 0];

beforeEach(() => {
  for (const k of Object.keys(db)) delete db[k];
  failOn = null;
  signedIn = "student-1";
  jest.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => jest.restoreAllMocks());

describe("the server", () => {
  const body = { ...attempt, answers, owner: "student-1" };

  it("stores a paper and its answers once, however often it is sent", async () => {
    expect(await call(body)).toMatchObject({ status: 200, saved: true });
    expect(await call(body)).toMatchObject({ status: 200, saved: true });
    expect(counts()).toEqual([1, 2]);
    expect(db.learning_events.map((e) => [e.question_ref, e.correct, e.created_at])).toEqual([["moments-e1", true, attempt.at], ["moments-e2", false, attempt.at]]);
  });

  it("keeps a second sitting of the same paper as its own", async () => {
    await call(body);
    await call({ ...body, at: "2026-12-20T10:00:00.000Z" });
    expect(counts()).toEqual([2, 4]);
  });

  it("asks again when only half went in, then adds just the missing half", async () => {
    failOn = "learning_events";
    expect(await call(body)).toMatchObject({ status: 500 });
    expect(counts()).toEqual([1, 0]);
    failOn = null;
    expect(await call(body)).toMatchObject({ saved: true });
    expect(counts()).toEqual([1, 2]);
  });

  it("never saves one student's paper to another, or to nobody", async () => {
    signedIn = "student-2";
    expect(await call(body)).toMatchObject({ saved: false, signedOut: true });
    signedIn = null;
    expect(await call(body)).toMatchObject({ saved: false, signedOut: true });
    expect(counts()).toEqual([0, 0]);
  });

  it("dates answers now when the device's clock is ahead, and still only once", async () => {
    const later = { ...body, at: new Date(Date.now() + 86_400_000).toISOString() };
    await call(later);
    await call(later);
    expect(counts()).toEqual([1, 2]);
    expect(Date.parse(String(db.learning_events[0].created_at))).toBeLessThanOrEqual(Date.now());
  });
});

describe("the page", () => {
  type Saver = typeof import("@/lib/alevel/exam-saver");
  const store = new Map<string, string>();
  let fetchMock: jest.Mock;
  /** The page opened afresh: only what the browser stored is left. */
  const open = (): Saver => {
    let saver!: Saver;
    jest.isolateModules(() => {
      saver = jest.requireActual<Saver>("@/lib/alevel/exam-saver");
    });
    saver.setExamOwner("student-1");
    return saver;
  };
  const online = async (_url: string, init: { body: string }) => handle(init.body);
  const offline = async () => {
    throw new TypeError("Failed to fetch");
  };

  beforeEach(() => {
    store.clear();
    Object.assign(globalThis, {
      localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) },
      fetch: (fetchMock = jest.fn(online)),
    });
    jest.useFakeTimers({ doNotFake: ["nextTick", "setImmediate", "queueMicrotask"] });
  });
  afterEach(() => jest.useRealTimers());

  it("saves at once when the connection is good, and leaves nothing waiting", async () => {
    const page = open();
    await page.saveFinishedExam(attempt, answers);
    expect(page.examSaveState(attempt.paper)).toBe("saved");
    expect(page.loadUnsent()).toEqual([]);
    expect(counts()).toEqual([1, 2]);
  });

  it("tries again by itself until it is saved", async () => {
    const page = open();
    fetchMock.mockImplementation(offline);
    await page.saveFinishedExam(attempt, answers);
    expect(page.examSaveState(attempt.paper)).toBe("waiting");
    await jest.advanceTimersByTimeAsync(page.RETRY_MS[0]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    fetchMock.mockImplementation(online);
    await jest.advanceTimersByTimeAsync(page.RETRY_MS[1]);
    expect(page.examSaveState(attempt.paper)).toBe("saved");
    expect(counts()).toEqual([1, 2]);
    await jest.advanceTimersByTimeAsync(600_000);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("saves it on a later visit if the page was closed", async () => {
    fetchMock.mockImplementation(offline);
    await open().saveFinishedExam(attempt, answers);
    fetchMock.mockImplementation(online);
    const later = open();
    expect(later.examSaveState(attempt.paper)).toBe("waiting");
    await later.sendUnsentExams();
    expect(later.loadUnsent()).toEqual([]);
    expect(counts()).toEqual([1, 2]);
  });

  it("does not store it twice when it was the server's answer that got lost", async () => {
    const page = open();
    fetchMock.mockImplementationOnce(async (url: string, init: { body: string }) => {
      await online(url, init);
      throw new TypeError("Failed to fetch");
    });
    await page.saveFinishedExam(attempt, answers);
    expect(page.examSaveState(attempt.paper)).toBe("waiting");
    await page.sendUnsentExams();
    expect(page.examSaveState(attempt.paper)).toBe("saved");
    expect(counts()).toEqual([1, 2]);
  });

  it("waits for its own student on a shared computer", async () => {
    fetchMock.mockImplementation(offline);
    await open().saveFinishedExam(attempt, answers);
    fetchMock.mockImplementation(online);
    signedIn = "student-2";
    const page = open();
    await page.sendUnsentExams();
    expect(page.examSaveState(attempt.paper)).toBe("signed-out");
    expect(counts()).toEqual([0, 0]);
    signedIn = "student-1";
    await page.sendUnsentExams();
    expect(counts()).toEqual([1, 2]);
  });

  it("keeps a signed-out student's paper in the browser only, with nothing waiting", async () => {
    signedIn = null;
    const page = open();
    page.setExamOwner(null);
    await page.saveFinishedExam(attempt, answers);
    expect(page.examSaveState(attempt.paper)).toBeNull();
    expect(page.loadUnsent()).toEqual([]);
    expect(store.get("mathrix_alevel_exam_attempts")).toContain("Moments");
    expect(counts()).toEqual([0, 0]);
  });
});
