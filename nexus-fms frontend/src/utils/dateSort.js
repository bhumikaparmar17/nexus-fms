/**
 * Shared cross-browser date parsing & sorting utilities for Nexus FMS.
 *
 * Safely parses:
 *  - MySQL DATETIME strings: "YYYY-MM-DD HH:mm:ss" (avoids Safari/iOS Invalid Date / NaN)
 *  - ISO-8601 timestamps:    "YYYY-MM-DDTHH:mm:ss(.sss)?(Z|±HH:MM)?"
 *  - Date-only strings:      "YYYY-MM-DD" (optionally combined with a timeSlot like "09:00 - 10:30" or "9:00")
 *  - Date instances, null, undefined, empty or invalid values (always returns null, never NaN)
 *
 * Calendar date & wall-clock time components from MySQL DATETIME and date-only strings are
 * converted via Date.UTC(...) so ordering is deterministic across all browsers and timezones
 * without shifting dates or blindly appending 'Z'.
 */

const MYSQL_DATETIME_RE = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.(\d{1,3}))?$/;
const DATE_ONLY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_TZ_RE = /(Z|[+-]\d{2}:?\d{2})$/i;
const SLOT_START_RE = /^(\d{1,2}):(\d{2})/;

function parseTimeSlotStart(timeSlot) {
  if (!timeSlot || typeof timeSlot !== 'string') return { hour: 0, minute: 0 };
  const startPart = timeSlot.split('-')[0].trim();
  const m = startPart.match(SLOT_START_RE);
  if (!m) return { hour: 0, minute: 0 };
  const hour = parseInt(m[1], 10);
  const minute = parseInt(m[2], 10);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return { hour: 0, minute: 0 };
  return { hour, minute };
}

/**
 * Parse a date/datetime value into a numeric sortable timestamp (ms) or null if missing/invalid.
 * Never returns NaN.
 */
export function parseSortableTimestamp(value, timeSlot = null) {
  if (value === null || value === undefined || value === '') return null;

  if (value instanceof Date) {
    const t = value.getTime();
    return Number.isNaN(t) ? null : t;
  }

  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }

  const str = String(value).trim();
  if (!str) return null;

  // 1. Explicit timezone-aware ISO string (e.g. "...Z" or "...+01:00") — parse natively
  if (str.includes('T') && ISO_TZ_RE.test(str)) {
    const t = Date.parse(str);
    return Number.isNaN(t) ? null : t;
  }

  // 2. MySQL DATETIME or local ISO without timezone ("YYYY-MM-DD HH:mm:ss" / "YYYY-MM-DDTHH:mm:ss")
  const dtMatch = str.match(MYSQL_DATETIME_RE);
  if (dtMatch) {
    const year = parseInt(dtMatch[1], 10);
    const month = parseInt(dtMatch[2], 10);
    const day = parseInt(dtMatch[3], 10);
    const hour = parseInt(dtMatch[4], 10);
    const minute = parseInt(dtMatch[5], 10);
    const second = dtMatch[6] ? parseInt(dtMatch[6], 10) : 0;
    const ms = dtMatch[7] ? parseInt(dtMatch[7].padEnd(3, '0'), 10) : 0;
    const t = Date.UTC(year, month - 1, day, hour, minute, second, ms);
    return Number.isNaN(t) ? null : t;
  }

  // 3. Date-only string ("YYYY-MM-DD"), optionally combined with timeSlot start time
  const dMatch = str.match(DATE_ONLY_RE);
  if (dMatch) {
    const year = parseInt(dMatch[1], 10);
    const month = parseInt(dMatch[2], 10);
    const day = parseInt(dMatch[3], 10);
    const { hour, minute } = parseTimeSlotStart(timeSlot);
    const t = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
    return Number.isNaN(t) ? null : t;
  }

  // 4. Fallback for other valid date strings (never returning NaN)
  const fallback = Date.parse(str);
  return Number.isNaN(fallback) ? null : fallback;
}

/**
 * Deterministic comparator for sorting records by a date/timestamp field.
 * - NULL / invalid dates ALWAYS sort to the bottom in both 'asc' and 'desc' order.
 * - Equal timestamps (or both NULL) tie-break deterministically by numeric record ID.
 */
export function compareByDateField(a, b, { getDate, getTimeSlot = null, direction = 'asc' }) {
  const isAsc = direction !== 'desc';
  const tA = parseSortableTimestamp(getDate(a), getTimeSlot ? getTimeSlot(a) : null);
  const tB = parseSortableTimestamp(getDate(b), getTimeSlot ? getTimeSlot(b) : null);

  const idA = Number(a?.id || 0);
  const idB = Number(b?.id || 0);
  const idTieBreak = isAsc ? idA - idB : idB - idA;

  if (tA === null && tB === null) return idTieBreak;
  if (tA === null) return 1; // NULLs always last
  if (tB === null) return -1;

  if (tA !== tB) {
    return isAsc ? tA - tB : tB - tA;
  }
  return idTieBreak;
}
