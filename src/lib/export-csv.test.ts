import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "./export-csv";

describe("planillas para Excel", () => {
  it("escapa separadores, comillas y saltos de línea", () => {
    expect(csvCell('Ana "la de 5°"; turno')).toBe('"Ana ""la de 5°""; turno"');
    expect(csvCell("línea 1\nlínea 2")).toBe('"línea 1\nlínea 2"');
  });
  it("no deja pasar fórmulas de Excel", () => {
    expect(csvCell("=HYPERLINK(\"http://x\")")).toBe("\"'=HYPERLINK(\"\"http://x\"\")\"");
    expect(csvCell("+54 9 11")).toBe("'+54 9 11");
    expect(csvCell("@algo")).toBe("'@algo");
    expect(csvCell(-1500)).toBe("-1500");
  });
  it("empieza con BOM y usa ; para que Excel en español la abra bien", () => {
    const csv = toCsv(["Nombre", "Monto"], [["Lucía", 20000]]);
    expect(csv.startsWith("﻿")).toBe(true);
    expect(csv).toContain("Nombre;Monto\r\nLucía;20000\r\n");
  });
});
