// All stock arithmetic lives here. Everything is counted in single pieces and
// only turned back into "cases + loose pieces" when it is shown.
//
// item:  { id, name, pcsPerCase, weight, unit, lowCases, hidden? }
// entry: { id, itemId, type: "in" | "out", date: "YYYY-MM-DD", pcs, party, note,
//          reason?: "opening" | "count", at, by, cancelled? }

const pad = (n) => String(n).padStart(2, "0");

export function toDay(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function shiftDay(day, by) {
  const [y, m, d] = day.split("-").map(Number);
  return toDay(new Date(y, m - 1, d + by));
}

export function monthRange(day) {
  const [y, m] = day.split("-").map(Number);
  return { from: toDay(new Date(y, m - 1, 1)), to: toDay(new Date(y, m, 0)) };
}

export function showDay(day, options = { day: "numeric", month: "short", year: "numeric" }) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", options);
}

export const signedPcs = (entry) => (entry.type === "in" ? entry.pcs : -entry.pcs);

/** Split pieces into full cases and loose pieces. */
export function split(pcs, pcsPerCase) {
  const sign = pcs < 0 ? -1 : 1;
  const all = Math.abs(pcs);
  return { cases: sign * Math.floor(all / pcsPerCase) || 0, loose: sign * (all % pcsPerCase) || 0 };
}

const count = (n, one, many) => `${n.toLocaleString("en-IN")} ${Math.abs(n) === 1 ? one : many}`;
export const showCases = (n) => count(n, "case", "cases");
export const showPcs = (n) => count(n, "pc", "pcs");

export function showQty(pcs, pcsPerCase) {
  const { cases, loose } = split(pcs, pcsPerCase);
  if (!loose) return showCases(cases);
  if (!cases) return showPcs(loose);
  return `${showCases(cases)} + ${showPcs(Math.abs(loose))}`;
}

/** The full sum, as written on a carton slip: "2 cases × 12 pcs + 7 pcs = 31 pcs" */
export function showSum(pcs, pcsPerCase) {
  const { cases, loose } = split(pcs, pcsPerCase);
  if (!cases) return showPcs(pcs);
  return `${showCases(cases)} × ${showPcs(pcsPerCase)}${loose ? ` + ${showPcs(Math.abs(loose))}` : ""} = ${showPcs(pcs)}`;
}

/** The same product in another case size, or undefined if it is not in the list. */
export const withPacking = (items, item, pcsPerCase) =>
  items.find((i) => i.name === item.name && i.weight === item.weight && i.unit === item.unit && i.pcsPerCase === pcsPerCase);

/** Total weight in kg or L, whichever the item uses. */
export function totalWeight(item, pcs) {
  const small = item.unit === "g" || item.unit === "ml";
  return Math.round(pcs * item.weight * (small ? 1 : 1000)) / 1000;
}

export const bigUnit = (item) => (item.unit === "g" || item.unit === "kg" ? "kg" : "L");
export const showWeight = (item, pcs) =>
  `${totalWeight(item, pcs).toLocaleString("en-IN", { maximumFractionDigits: 3 })} ${bigUnit(item)}`;
export const showPacking = (item) => `${showPcs(item.pcsPerCase)} × ${item.weight} ${item.unit}`;

export const live = (entries) => entries.filter((e) => !e.cancelled);

/** Pieces in the godown for every item: { [itemId]: pcs } */
export function balances(entries) {
  const out = {};
  for (const e of live(entries)) out[e.itemId] = (out[e.itemId] || 0) + signedPcs(e);
  return out;
}

/**
 * The most that can go out on `day` without the stock going below zero on that
 * day or any later one. This matters when an old date is entered late.
 */
export function availableOn(entries, itemId, day) {
  const mine = live(entries).filter((e) => e.itemId === itemId);
  let running = 0;
  const later = {};
  for (const e of mine) {
    if (e.date <= day) running += signedPcs(e);
    else later[e.date] = (later[e.date] || 0) + signedPcs(e);
  }
  let lowest = running;
  for (const date of Object.keys(later).sort()) {
    running += later[date];
    lowest = Math.min(lowest, running);
  }
  return lowest;
}

export function canCancel(entries, entry) {
  return entry.type === "out" || availableOn(entries, entry.itemId, entry.date) >= entry.pcs;
}

/** Opening, in, out and closing pieces per item for a range of days. */
export function sheetRows(items, entries, from, to) {
  const rows = new Map(items.map((item) => [item.id, { item, opening: 0, in: 0, out: 0, closing: 0 }]));
  for (const e of live(entries)) {
    const row = rows.get(e.itemId);
    if (!row || e.date > to) continue;
    if (e.date < from) row.opening += signedPcs(e);
    else row[e.type] += e.pcs;
  }
  for (const row of rows.values()) row.closing = row.opening + row.in - row.out;
  return [...rows.values()].filter((r) => r.opening || r.in || r.out);
}

export const byName = (a, b) => a.name.localeCompare(b.name) || a.pcsPerCase - b.pcsPerCase;
export const newestFirst = (a, b) => b.date.localeCompare(a.date) || b.at - a.at;
