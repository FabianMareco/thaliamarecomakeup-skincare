import { describe, expect, it } from "vitest";
import { POST_DEFAULTS, postSpecSchema, titleRuns } from "./posts";

describe("posteos", () => {
  it("el título pone en cursiva lo que va entre asteriscos", () => {
    expect(titleRuns("Novias, 15 años *y eventos*")).toEqual([
      { text: "Novias, 15 años ", italic: false },
      { text: "y eventos", italic: true },
    ]);
    expect(titleRuns("Sin cursiva")).toEqual([{ text: "Sin cursiva", italic: false }]);
    expect(titleRuns("Asterisco *suelto")).toEqual([{ text: "Asterisco suelto", italic: false }]);
  });

  it("acepta textos vacíos, recorta la lista y rechaza textos muy largos", () => {
    const ok = postSpecSchema.parse({ template: "makeup", format: "story", ...POST_DEFAULTS.makeup, eyebrow: "", list: "a\n\n b \nc\nd\ne\nf\ng" });
    expect(ok.eyebrow).toBe("");
    expect(ok.list).toEqual(["a", "b", "c", "d", "e", "f"]);
    expect(ok.veil).toBe(70);
    expect(postSpecSchema.safeParse({ template: "portada", format: "post", ...POST_DEFAULTS.portada, title: "x".repeat(81) }).success).toBe(false);
    expect(postSpecSchema.safeParse({ template: "otro", format: "post", ...POST_DEFAULTS.portada }).success).toBe(false);
  });
});
