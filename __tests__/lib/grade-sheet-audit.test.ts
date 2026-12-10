import { auditGradeSheet, isSentenceAnswer, pupilTyped } from "@/lib/grade-sheet-audit";
import { readChecks, type SheetQuestion } from "@/lib/topic-sheets";
import type { GradeSheet } from "@/lib/grade-sheets";

const q = (id: number, difficulty: SheetQuestion["difficulty"], question: string, answer: string): SheetQuestion => ({
  id, question, answer, difficulty, marks: 2, method: [], markScheme: [],
});

const sheet = (questions: SheetQuestion[], checked = true): GradeSheet => ({
  topicId: "t", topicName: "T", grade: 3, questions, totalMarks: 0, generatedAt: "", checked, removed: 0,
});

describe("an answer as a pupil types it", () => {
  it("writes LaTeX the way a phone keyboard would", () => {
    expect(pupilTyped("$\\frac{3}{4}$")).toBe("3/4");
    expect(pupilTyped("$n^2 + 2n$")).toBe("n² + 2n");
    expect(pupilTyped("$x=-1\\pm\\frac{\\sqrt{10}}{2}$")).toBe("x=-1±√10/2");
    expect(pupilTyped("$-1 \\leq x \\leq 4$")).toBe("-1 ≤ x ≤ 4");
    expect(pupilTyped("$8\\left(n+1\\right)$")).toBe("8(n+1)");
    expect(pupilTyped("$\\frac{1}{3}(\\mathbf{b}-\\mathbf{a})$")).toBe("1/3(b-a)");
  });

  it("tells a sentence from a value", () => {
    expect(isSentenceAnswer("The sum is always even.")).toBe(true);
    expect(isSentenceAnswer("$3(n+1)$")).toBe(false);
    expect(isSentenceAnswer("Positive correlation")).toBe(false);
  });
});

describe("auditing a saved sheet", () => {
  it("finds nothing wrong with a full, checked, markable sheet", () => {
    const full = sheet([
      q(1, "easy", "Work out $3 + 4$.", "$7$"),
      q(2, "easy", "Expand $4(x + 3)$.", "$4x + 12$"),
      q(3, "easy", "Simplify $2x + 3x$.", "$5x$"),
      q(4, "medium", "Work out $\\frac{1}{2} + \\frac{1}{4}$.", "$\\frac{3}{4}$"),
      q(5, "medium", "Solve $2x = 10$.", "$x = 5$"),
      q(6, "hard", "Solve $x^2 = 9$.", "$x = 3$ or $x = -3$"),
      q(7, "exam", "A box holds $12$ eggs. How many in $5$ boxes?", "$60$"),
    ]);
    expect(auditGradeSheet(full)).toEqual([]);
  });

  it("flags a sentence answer, an empty set, a thin sheet and an unchecked one", () => {
    const kinds = auditGradeSheet(sheet([q(1, "easy", "Prove that $2n$ is even.", "The number is always even.")], false)).map((f) => f.kind);
    expect(kinds).toEqual(expect.arrayContaining(["unchecked", "thin", "sentence"]));
    expect(auditGradeSheet(sheet([q(1, "easy", "a", "$1$")])).filter((f) => f.kind === "empty-set").map((f) => ("set" in f ? f.set : ""))).toEqual([
      "Practice",
      "Exam-style",
    ]);
  });

  it("flags an answer an exact solver works out differently", () => {
    const findings = auditGradeSheet(sheet([q(1, "easy", "Work out $6 \\times 7$.", "$48$")]));
    expect(findings.some((f) => f.kind === "solver-disagrees")).toBe(true);
  });
});

describe("the checker's reasons", () => {
  it("keeps the reason for each question turned down, and says when one was not mentioned", () => {
    const questions = [q(1, "easy", "a", "1"), q(2, "easy", "b", "2"), q(3, "easy", "c", "3")];
    const reply = JSON.stringify({
      checks: [
        { id: 1, correct: true, problem: "" },
        { id: 2, correct: false, problem: "The velocity axis has no units." },
      ],
    });
    const read = readChecks(reply, questions)!;
    expect([...read.passed]).toEqual([1]);
    expect(read.problems.get(2)).toBe("The velocity axis has no units.");
    expect(read.problems.get(3)).toBe("not mentioned by the checker");
    expect(readChecks("not json", questions)).toBeNull();
  });
});

describe("the solver's view of any saved question", () => {
  it("accepts a right answer however the solver writes it, and still catches a wrong one", () => {
    const { solverDisagreement } = jest.requireActual("@/lib/grade-sheet-audit") as typeof import("@/lib/grade-sheet-audit");
    // Both pairs given, where the solver gives one; surds, where it gives decimals.
    expect(solverDisagreement("Solve the simultaneous equations $y=x+2$ and $y=x^2-4$.", "$(x,y)=(3,5)$ or $(-2,0)$")).toBeNull();
    expect(solverDisagreement("Solve the simultaneous equations $y=x+1$ and $y=x^2-3x+3$.", "$(x,y)=(2+\\sqrt{2},3+\\sqrt{2})$ or $(2-\\sqrt{2},3-\\sqrt{2})$")).toBeNull();
    expect(solverDisagreement("Solve $\\frac{1}{x-1}+\\frac{1}{x+1}=1$.", "$x=1+\\sqrt{2}$ or $x=1-\\sqrt{2}$")).toBeNull();
    // A wrong one, as found in a saved sheet.
    expect(solverDisagreement("Calculate $5^3 \\times 4^2$.", "500")).toBe("2000");
  });
});
