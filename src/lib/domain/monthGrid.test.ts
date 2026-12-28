import { describe, expect, it } from "vitest";
import { addMonthsStr, isValidMonthStr, monthLabel, monthWeeks } from "./monthGrid";

describe("mini calendario", () => {
  it("arma las semanas de lunes a domingo que cubren el mes", () => {
    const w = monthWeeks("2027-01"); // el 1/1/2027 es viernes
    expect(w[0][0]).toBe("2026-12-28");
    expect(w[0][4]).toBe("2027-01-01");
    expect(w.at(-1)!.includes("2027-01-31")).toBe(true);
    expect(w.length).toBe(5);
    expect(monthWeeks("2021-02").length).toBe(4); // febrero 2021 empieza lunes y tiene 28 días
    expect(monthWeeks("2026-08").length).toBe(6);
  });

  it("cambia de mes y de año", () => {
    expect(addMonthsStr("2026-12", 1)).toBe("2027-01");
    expect(addMonthsStr("2027-01", -1)).toBe("2026-12");
    expect(monthLabel("2027-01")).toBe("Enero 2027");
    expect(isValidMonthStr("2027-13")).toBe(false);
    expect(isValidMonthStr("2027-02")).toBe(true);
  });
});
