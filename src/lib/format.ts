// How dates and amounts of water are written on the pages.
import { TIME_ZONE } from "@/lib/dates";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

// "2027-01-02" becomes "2 Jan 2027". The months are listed here because the
// built-in British format writes "Sept".
export function formatDate(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

// A moment in Romanian time, for example "2 Jan 2027, 14:05".
export function formatDateTime(moment: Date) {
  // The Swedish locale writes "2027-01-02 14:05:00".
  const [date, time] = moment
    .toLocaleString("sv-SE", { timeZone: TIME_ZONE })
    .split(" ");
  return `${formatDate(date)}, ${time.slice(0, 5)}`;
}

export const formatMm = (value: number) => `${value.toFixed(1)} mm`;
