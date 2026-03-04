import { parseCsvText, toImportItemsFromCsv } from "@/lib/csv-import";

describe("csv-import", () => {
  it("parse les lignes CSV avec en-tetes", () => {
    const rows = parseCsvText("title,content,answer\nQ1,C1,A1\nQ2,C2,A2");
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ title: "Q1", content: "C1", answer: "A1" });
  });

  it("convertit le CSV vers le format d'import", () => {
    const items = toImportItemsFromCsv("title,content,answer,tags\nQ1,C1,A1,tag1;tag2");
    expect(items[0]).toMatchObject({
      title: "Q1",
      content: "C1",
      answer: "A1",
      tags: ["tag1", "tag2"]
    });
  });
});
