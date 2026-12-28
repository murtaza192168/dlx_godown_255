// Made-up stock for the demo build (VITE_DEMO=1). Never part of the real records.
import { shiftDay, toDay } from "../stock";

const ITEMS = [
  ["Kikkoman Soy Sauce", 12, 1, "L", 5, 40],
  ["Kara Coconut Milk", 24, 400, "ml", 10, 65],
  ["Lee Kum Kee Oyster Sauce", 12, 510, "g", 5, 22],
  ["Arborio Rice", 10, 1, "kg", 4, 18],
  ["Kewpie Mayonnaise", 20, 500, "g", 6, 8],
];
const MOVES = [
  [0, "out", 2, 6, 0, "Shop 304/305"], [1, "out", 2, 12, 10, "Shop 304/305"],
  [2, "in", 1, 15, 0, "Supplier"], [3, "out", 1, 3, 4, "Hotel order"],
  [4, "out", 0, 4, 5, "Shop 304/305"], [1, "in", 0, 20, 0, "Supplier"], [0, "out", 0, 5, 3, "Hotel order"],
];

export default function sample() {
  const today = toDay();
  const items = {};
  const entries = {};
  let n = 0;
  const add = (i, type, daysAgo, pcs, more) => {
    const id = `e${++n}`;
    entries[id] = { id, itemId: `i${i}`, type, date: shiftDay(today, -daysAgo), pcs, party: "", note: "", by: "", at: n, ...more };
  };
  ITEMS.forEach(([name, pcsPerCase, weight, unit, lowCases, cases], i) => {
    items[`i${i}`] = { id: `i${i}`, name, pcsPerCase, weight, unit, lowCases };
    add(i, "in", 5, cases * pcsPerCase, { reason: "opening" });
  });
  MOVES.forEach(([i, type, ago, cases, loose, party]) => add(i, type, ago, cases * ITEMS[i][1] + loose, { party }));
  return { items, entries };
}
