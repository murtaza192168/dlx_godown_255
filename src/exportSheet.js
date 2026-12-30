import writeExcelFile from "write-excel-file/browser";
import { bigUnit, casesOf, showDay, totalWeight } from "./stock";

const REASON = { opening: "Stock at start", count: "Count corrected" };
const head = (labels) => labels.map((value) => ({ value, fontWeight: "bold", backgroundColor: "#E7E1D4", wrap: true }));
const widths = (list) => list.map((width) => ({ width }));

/** Two-tab workbook: the stock sheet, and every entry behind it. Numbers stay numbers. */
export default function exportSheet({ title, rows, list, items, fileName }) {
  const cases = (pcs, item) => casesOf(pcs, item.pcsPerCase);
  const stock = [
    [{ value: `Godown 255, Kasai Mohallah: ${title}`, fontWeight: "bold", fontSize: 14 }],
    [],
    head([
      "Item", "Pcs in 1 case", "Weight of 1 pc", "Opening cases", "In cases",
      "Out cases", "Closing cases", "Closing total pcs", "Closing weight", "Unit",
    ]),
    ...rows.map(({ item, opening, in: came, out, closing }) => [
      item.name, item.pcsPerCase, `${item.weight} ${item.unit}`,
      cases(opening, item), cases(came, item), cases(out, item), cases(closing, item),
      closing, totalWeight(item, closing), bigUnit(item),
    ]),
  ];
  const entries = [
    head(["Date", "In / Out", "Item", "Cases", "Pcs in 1 case", "Total pcs", "From / To", "Note", "Entered by", "Status"]),
    ...[...list].reverse().flatMap((entry) => {
      const item = items.find((i) => i.id === entry.itemId);
      if (!item) return [];
      return [[
        showDay(entry.date), entry.type === "in" ? "In" : "Out", item.name,
        cases(entry.pcs, item), item.pcsPerCase, entry.pcs,
        entry.party || null, entry.note || REASON[entry.reason] || null, entry.by || null, entry.cancelled ? "Cancelled" : null,
      ]];
    }),
  ];
  return writeExcelFile([
    { sheet: "Stock sheet", data: stock, columns: widths([34, 10, 11, 10, 10, 10, 10, 10, 11, 7]) },
    { sheet: "Entries", data: entries, columns: widths([14, 9, 34, 9, 10, 10, 24, 28, 26, 11]) },
  ]).toFile(fileName);
}
