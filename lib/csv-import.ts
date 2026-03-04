type ParsedRow = Record<string, string>;

function parseCsvLine(line: string) {
  const values: string[] = [];
  let current = "";
  let quoted = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];

    if (char === "\"") {
      if (quoted && line[index + 1] === "\"") {
        current += "\"";
        index += 1;
      } else {
        quoted = !quoted;
      }
      continue;
    }

    if (char === "," && !quoted) {
      values.push(current.trim());
      current = "";
      continue;
    }

    current += char;
  }

  values.push(current.trim());
  return values;
}

export function parseCsvText(csv: string) {
  const lines = csv
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    throw new Error("CSV invalide: au moins un en-tete et une ligne de donnees sont requis.");
  }

  const headers = parseCsvLine(lines[0]).map((header) => header.trim());
  const rows: ParsedRow[] = lines.slice(1).map((line) => {
    const values = parseCsvLine(line);
    const row: ParsedRow = {};
    headers.forEach((header, index) => {
      row[header] = values[index] ?? "";
    });
    return row;
  });

  return rows;
}

export function toImportItemsFromCsv(csv: string) {
  const rows = parseCsvText(csv);

  return rows.map((row) => ({
    title: row.title ?? "",
    content: row.content || row.title || "",
    answer: row.answer ?? "",
    categoryName: row.categoryName || undefined,
    subCategory: row.subCategory || undefined,
    difficulty: row.difficulty ? Number(row.difficulty) : undefined,
    tags: row.tags
      ? row.tags
          .split(";")
          .map((tag) => tag.trim())
          .filter(Boolean)
      : [],
    dateReference: row.dateReference || undefined
  }));
}
