import { canConfirm } from "@/lib/homework/dialog";

describe("when a teacher's confirm box may be pressed", () => {
  it("always, when there is nothing to type", () => {
    expect(canConfirm({}, "")).toBe(true);
  });

  it("for a delete, only once the name is typed, in any case or spacing", () => {
    const spec = { input: { label: "Type the class name", mustMatch: "5 Falcons" } };
    expect(canConfirm(spec, "")).toBe(false);
    expect(canConfirm(spec, "5 Falc")).toBe(false);
    expect(canConfirm(spec, "6 Falcons")).toBe(false);
    expect(canConfirm(spec, "5 falcons")).toBe(true);
    expect(canConfirm(spec, "  5   FALCONS ")).toBe(true);
  });

  it("for a rename, only when the name is not blank and has changed", () => {
    const spec = { input: { label: "Name", initial: "Amara K", mustChange: true } };
    expect(canConfirm(spec, "Amara K")).toBe(false);
    expect(canConfirm(spec, " Amara K ")).toBe(false);
    expect(canConfirm(spec, "   ")).toBe(false);
    expect(canConfirm(spec, "Amara Khan")).toBe(true);
  });

  it("for any other box, when something is typed", () => {
    expect(canConfirm({ input: { label: "Name" } }, "")).toBe(false);
    expect(canConfirm({ input: { label: "Name" } }, "x")).toBe(true);
  });
});
