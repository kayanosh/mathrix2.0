import { checkAgainstAnswerKey } from "@/lib/alevel/answer-key";
import { getVerificationBadge } from "@/lib/verification-badge";

const check = (id: string, conclusion: string) => checkAgainstAnswerKey(`alevel:${id}`, conclusion);

describe("Mr Mathrix's whiteboard answer, checked against the bank's answer", () => {
  it("agrees with a right answer, however it is written", () => {
    expect(check("trig-functions-w3", "The vertical asymptotes are $x = \\dfrac{\\pi}{2}$ and $x = \\dfrac{3\\pi}{2}$.")).toBe(true);
    expect(check("trig-functions-w4", "$\\operatorname{cosec} x = \\frac{5}{4}$")).toBe(true);
    expect(check("algebraic-methods-e5", "$f(x) = (x + 1)(x - 2)^2$")).toBe(true);
    expect(check("correlation-p5", "The stopping distance is $51$ m.")).toBe(true);
    expect(check("projectiles-w1", "The horizontal component is $19.9$ m s$^{-1}$ (3 s.f.)")).toBe(true);
  });

  it("disagrees with a wrong one", () => {
    expect(check("trig-functions-w3", "$x = \\frac{\\pi}{2}$ and $x = \\pi$")).toBe(false);
    expect(check("trig-functions-w4", "cosec x = 5/3")).toBe(false);
  });

  it("has nothing to say without a known question, or for an explanation the student marks", () => {
    expect(checkAgainstAnswerKey("alevel:no-such-question", "$1$")).toBeNull();
    expect(checkAgainstAnswerKey("gcse:fractions", "$1$")).toBeNull();
    expect(checkAgainstAnswerKey(undefined, "$1$")).toBeNull();
    expect(check("correlation-p6", "Strong positive correlation")).toBeNull();
  });

  it("shows on the badge: checked against the answer, or clearly not matching", () => {
    const base = { preCasVerified: false, postCasVerified: false, criticVerified: true, toolChecksPassed: false, warnings: [] };
    expect(getVerificationBadge({ casVerified: false, verification: { ...base, confidence: "high", answerKeyVerified: true } })).toMatchObject({ level: "verified", label: "Checked against the answer" });
    expect(getVerificationBadge({ casVerified: false, verification: { ...base, confidence: "low", answerKeyVerified: false } })?.level).toBe("unverified");
    // Without the bank's answer, a lone review is still only "not fully verified".
    expect(getVerificationBadge({ casVerified: false, verification: { ...base, confidence: "low" } })?.level).toBe("unverified");
  });
});
