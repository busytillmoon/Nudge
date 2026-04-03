function daysDiff(start: Date | string, end: Date | string) {
  const DAY_IN_MS = (1000 * 60 * 60 * 24)

  const startDate = new Date(start);
  startDate.setHours(0, 0, 0, 0)

  const endDate = new Date(end);
  endDate.setHours(0, 0, 0, 0)

  const dMs = endDate.getTime() - startDate.getTime();
  const dDays = Math.floor(dMs / DAY_IN_MS);

  return dDays;
}

function hoursDiff(start: Date | string, end: Date | string) {
  const HOUR_IN_MS = (1000 * 60 * 60)

  const startDate = new Date(start);

  const endDate = new Date(end);

  const dMs = endDate.getTime() - startDate.getTime();
  const dHours = Math.floor(dMs / HOUR_IN_MS);

  // Return 0 if negative (end before start) or at least 0
  return Math.max(0, dHours);
}

// Format a Date to "YYYY-MM-DDTHH:mm" in UTC time for <input type="datetime-local">
function formatUTCForDatetimeLocal(_date: Date): string {
  const date = new Date(_date);
  const pad = (n: number) => String(n).padStart(2, "0");
  const year = date.getUTCFullYear();
  const month = pad(date.getUTCMonth() + 1);
  const day = pad(date.getUTCDate());
  const hours = pad(date.getUTCHours());
  const minutes = pad(date.getUTCMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function formatDateToLocalInput(_date: Date): string {
  const date = new Date(_date);
  const pad = (n: number) => String(n).padStart(2, "0");
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

/**
 * compare a Date is earlier than b Date
 */
function isDateLessThan(a: Date | string, b: Date | string) {
  const aDate = new Date(a);
  const bDate = new Date(b);

  return aDate.getTime() < bDate.getTime();
}


export { hoursDiff,daysDiff, isDateLessThan, formatUTCForDatetimeLocal, formatDateToLocalInput }
