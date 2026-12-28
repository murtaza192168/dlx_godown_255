import { Fragment, useState } from "react";
import {
  Box, Button, IconButton, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField,
  ToggleButton, ToggleButtonGroup, Typography,
} from "@mui/material";
import BackIcon from "@mui/icons-material/ChevronLeft";
import NextIcon from "@mui/icons-material/ChevronRight";
import EntryList from "../EntryList";
import { monthRange, newestFirst, sheetRows, shiftDay, showDay, showPacking, showQty, showWeight, toDay } from "../stock";
import { brand } from "../theme";

const COLUMNS = [["opening", "Opening"], ["in", "In"], ["out", "Out"], ["closing", "Closing"]];
// On a phone the item name gets its own line so all four counts fit without scrolling.
const phoneOnly = { display: { xs: "table-row", sm: "none" } };
const wideOnly = { display: { xs: "none", sm: "table-cell" } };
const cellColour = { in: brand.in, out: brand.out };

export default function Sheet({ items, entries, cancelEntry, setToast, canExport }) {
  const today = toDay();
  const [period, setPeriod] = useState("day");
  const [day, setDay] = useState(today);
  const byMonth = period === "month";
  const { from, to } = byMonth ? monthRange(day) : { from: day, to: day };
  const title = byMonth ? showDay(day, { month: "long", year: "numeric" }) : showDay(day, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const rows = sheetRows(items, entries, from, to);
  const list = entries.filter((e) => e.date >= from && e.date <= to).sort(newestFirst);
  const before = shiftDay(from, -1);
  const after = shiftDay(to, 1);

  async function download() {
    try {
      const { default: exportSheet } = await import("../exportSheet");
      await exportSheet({ title, rows, list, items, fileName: `Godown-255-${byMonth ? day.slice(0, 7) : day}.xlsx` });
    } catch {
      setToast({ key: Date.now(), text: "Could not make the Excel file. Please try again." });
    }
  }

  return (
    <Stack spacing={2}>
      <Stack className="no-print" spacing={2}>
        <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}>
          <Typography variant="h1">Stock sheet</Typography>
          <ToggleButtonGroup exclusive size="small" value={period} onChange={(_, next) => next && setPeriod(next)} aria-label="Sheet period">
            <ToggleButton value="day" sx={{ px: 2, minHeight: 44 }}>Day</ToggleButton>
            <ToggleButton value="month" sx={{ px: 2, minHeight: 44 }}>Month</ToggleButton>
          </ToggleButtonGroup>
        </Stack>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <IconButton aria-label="Earlier" onClick={() => setDay(before)}><BackIcon /></IconButton>
          <TextField
            type="date" label="Date" value={day} onChange={(e) => e.target.value && setDay(e.target.value)} fullWidth
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: today } }}
          />
          <IconButton aria-label="Later" disabled={after > today} onClick={() => setDay(after)}><NextIcon /></IconButton>
        </Stack>
      </Stack>

      <Box>
        <Typography variant="h2"><Box component="span" sx={{ display: "none", "@media print": { display: "inline" } }}>Godown 255, Kasai Mohallah: </Box>{title}</Typography>
      </Box>

      {rows.length ? (
        <Paper variant="outlined" sx={{ overflowX: "auto", "@media print": { overflow: "visible" } }}>
          <Table sx={{ "& td, & th": { px: { xs: 0.75, sm: 1.25 }, fontSize: { xs: ".9rem", sm: ".95rem" }, borderRight: 1, borderColor: "divider" }, "& td:last-child, & th:last-child": { borderRight: 0 } }}>
            <TableHead>
              <TableRow sx={{ bgcolor: brand.ink, "& th": { color: "#fff", fontWeight: 600 } }}>
                <TableCell sx={wideOnly}>Item</TableCell>
                {COLUMNS.map(([key, label]) => <TableCell key={key} align="right">{label}</TableCell>)}
                <TableCell align="right" sx={wideOnly}>Weight</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((row) => (
                <Fragment key={row.item.id}>
                <TableRow sx={{ ...phoneOnly, bgcolor: brand.ivory }}>
                  <TableCell component="th" scope="rowgroup" colSpan={4} sx={{ py: 1 }}>
                    <Box sx={{ fontWeight: 600, fontSize: "1rem" }}>{row.item.name}</Box>
                    <Box sx={{ color: "text.secondary", fontSize: ".85rem" }}>{showPacking(row.item)} · Closing weight {showWeight(row.item, row.closing)}</Box>
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell component="th" scope="row" sx={{ ...wideOnly, minWidth: 130 }}>
                    <Box sx={{ fontWeight: 600 }}>{row.item.name}</Box>
                    <Box sx={{ color: "text.secondary", fontSize: ".85rem" }}>{showPacking(row.item)}</Box>
                  </TableCell>
                  {COLUMNS.map(([key]) => (
                    <TableCell key={key} align="right" sx={{ width: { xs: "25%", sm: "auto" }, color: row[key] ? cellColour[key] : "text.secondary", fontWeight: key === "closing" ? 700 : 400 }}>
                      {row[key] || key === "opening" || key === "closing" ? showQty(row[key], row.item.pcsPerCase) : "–"}
                    </TableCell>
                  ))}
                  <TableCell align="right" sx={wideOnly}>{showWeight(row.item, row.closing)}</TableCell>
                </TableRow>
                </Fragment>
              ))}
            </TableBody>
          </Table>
        </Paper>
      ) : <Typography color="text.secondary">No stock recorded up to this date.</Typography>}

      {rows.length > 0 && canExport && (
        <Stack className="no-print" direction="row" spacing={1.5}>
          <Button variant="contained" onClick={download}>Download Excel</Button>
          <Button variant="outlined" onClick={() => window.print()}>Print</Button>
        </Stack>
      )}
      {list.length > 0 && (
        <Box>
          <Typography variant="h2" sx={{ mb: 1 }}>Entries</Typography>
          <EntryList list={list} items={items} entries={entries} cancelEntry={cancelEntry} showDate={byMonth} />
        </Box>
      )}
    </Stack>
  );
}
