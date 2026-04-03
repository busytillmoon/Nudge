const HANDLE_HEADERS = new Set([
  "handle",
  "author_handle",
  "twitter_handle",
  "x_handle",
  "username",
  "screen_name",
]);

const HANDLE_PATTERN = /^[A-Za-z0-9_]{1,15}$/;

export type ParsedHandlesCsv = {
  handles: string[];
  invalidRows: number;
};

function parseCsvRow(row: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let index = 0; index < row.length; index += 1) {
    const char = row[index];

    if (char === '"') {
      const next = row[index + 1];
      if (inQuotes && next === '"') {
        current += '"';
        index += 1;
        continue;
      }

      inQuotes = !inQuotes;
      continue;
    }

    if (char === "," && !inQuotes) {
      cells.push(current.trim());
      current = "";
      continue;
    }

    current += char;
  }

  cells.push(current.trim());
  return cells;
}

function normalizeHandle(raw: string): string | null {
  if (!raw) return null;

  let value = raw.trim().replace(/^\uFEFF/, "");
  value = value.replace(/^['"]+|['"]+$/g, "");
  if (!value) return null;

  const urlMatch = value.match(
    /^(?:https?:\/\/)?(?:www\.)?(?:x|twitter)\.com\/(?:#!\/)?@?([A-Za-z0-9_]{1,15})(?:[/?#].*)?$/i
  );

  if (urlMatch?.[1]) {
    value = urlMatch[1];
  } else {
    value = value.split(/[?#]/)[0] ?? value;
    if (value.includes("/")) {
      const segments = value.split("/").filter(Boolean);
      value = segments[segments.length - 1] ?? value;
    }
    value = value.replace(/^@+/, "");
  }

  value = value.trim().replace(/^@+/, "");
  if (!HANDLE_PATTERN.test(value)) return null;
  return value.toLowerCase();
}

export function parseHandlesFromCsvText(text: string): ParsedHandlesCsv {
  const rows = text
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map(parseCsvRow)
    .filter((row) => row.some((cell) => cell.trim().length > 0));

  if (rows.length === 0) {
    return { handles: [], invalidRows: 0 };
  }

  const headerIndex = rows[0].findIndex((cell) => HANDLE_HEADERS.has(cell.toLowerCase()));
  const hasHeader = headerIndex >= 0;
  const handleColumnIndex = hasHeader ? headerIndex : 0;
  const firstDataRow = hasHeader ? 1 : 0;

  const seen = new Set<string>();
  const handles: string[] = [];
  let invalidRows = 0;

  for (let rowIndex = firstDataRow; rowIndex < rows.length; rowIndex += 1) {
    const row = rows[rowIndex];
    const rawValue = (row[handleColumnIndex] ?? row[0] ?? "").trim();
    if (!rawValue) continue;

    const normalized = normalizeHandle(rawValue);
    if (!normalized) {
      invalidRows += 1;
      continue;
    }

    if (seen.has(normalized)) continue;
    seen.add(normalized);
    handles.push(normalized);
  }

  return { handles, invalidRows };
}
