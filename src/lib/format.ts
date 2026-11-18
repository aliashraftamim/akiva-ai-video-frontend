const numberFormat = new Intl.NumberFormat("en-US");

export function formatCount(value: number) {
  return numberFormat.format(value);
}

/** Formats a `YYYY-MM-DD` date (or the date part of an ISO date-time) in UTC. */
export function formatDate(iso: string) {
  return new Date(`${iso.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}
