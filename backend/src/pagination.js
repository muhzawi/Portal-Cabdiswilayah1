const DEFAULT_PAGE_SIZE = 50;
const MAX_PAGE_SIZE = 100;
const CURSOR_DATE_PATTERN = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\.\d{6}$/;

function isValidCursorDate(value) {
  if (value === null) return true;
  if (!CURSOR_DATE_PATTERN.test(value) || Number(value.slice(0, 4)) < 1000) {
    return false;
  }

  const dateTime = value.replace(" ", "T").slice(0, 19);
  const parsedDate = new Date(`${dateTime}Z`);
  return Number.isFinite(parsedDate.getTime())
    && parsedDate.toISOString().slice(0, 19) === dateTime;
}

export function parsePagination(query, validateCursor = () => true) {
  const rawLimit = query.limit;
  const limit = rawLimit === undefined ? DEFAULT_PAGE_SIZE : Number(rawLimit);
  if (
    (typeof rawLimit !== "undefined" && !/^\d+$/.test(String(rawLimit)))
    || !Number.isInteger(limit)
    || limit < 1
    || limit > MAX_PAGE_SIZE
  ) {
    throw new Error(`limit harus berupa angka antara 1 dan ${MAX_PAGE_SIZE}.`);
  }

  const rawCursor = query.cursor;
  if (rawCursor === undefined) return { limit, cursor: null };
  if (
    typeof rawCursor !== "string"
    || rawCursor.length > 512
    || !/^[A-Za-z0-9_-]+$/.test(rawCursor)
  ) {
    throw new Error("Cursor pagination tidak valid.");
  }

  let cursor;
  try {
    cursor = JSON.parse(Buffer.from(rawCursor, "base64url").toString("utf8"));
  } catch {
    throw new Error("Cursor pagination tidak valid.");
  }

  if (
    !cursor
    || typeof cursor !== "object"
    || Array.isArray(cursor)
    || !isValidCursorDate(cursor.createdAt)
    || !(cursor.createdAt === null || typeof cursor.createdAt === "string")
    || typeof cursor.id !== "string"
    || !cursor.id
    || cursor.id.length > 64
    || !validateCursor(cursor)
  ) {
    throw new Error("Cursor pagination tidak valid.");
  }

  return { limit, cursor };
}

export function encodeCursor(cursor) {
  return Buffer.from(JSON.stringify(cursor)).toString("base64url");
}
