import { useState } from "react";
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Paper, Typography } from "@mui/material";
import { canCancel, showDay, showSum } from "./stock";
import { brand } from "./theme";

const REASON = { opening: "Stock at start", count: "Count corrected" };

/** Entries as readable lines. Wrong ones are cancelled and stay crossed out. */
export default function EntryList({ list, items, entries, cancelEntry, showDate = false, showName = true }) {
  const [asking, setAsking] = useState(null);
  const itemOf = (entry) => items.find((i) => i.id === entry.itemId);
  const rows = list.filter(itemOf);
  const allowed = asking && canCancel(entries, asking);

  return (
    <Paper variant="outlined">
      {rows.map((entry, index) => {
        const item = itemOf(entry);
        const isIn = entry.type === "in";
        const details = [
          showDate && showDay(entry.date),
          REASON[entry.reason],
          entry.party && `${isIn ? "From" : "To"}: ${entry.party}`,
          entry.note,
          entry.by && `by ${entry.by}`,
        ].filter(Boolean).join(" · ");
        return (
          <Box key={entry.id} sx={{ display: "flex", alignItems: "center", gap: 1.5, p: 1.5, borderTop: index ? 1 : 0, borderColor: "divider" }}>
            <Box sx={{ width: 46, flex: "none", textAlign: "center", py: 0.5, borderRadius: 1, fontWeight: 700, fontSize: ".9rem", color: isIn ? brand.in : brand.out, bgcolor: isIn ? brand.inSoft : brand.outSoft }}>
              {isIn ? "IN" : "OUT"}
            </Box>
            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
              <Box sx={{ textDecoration: entry.cancelled ? "line-through" : "none", color: entry.cancelled ? "text.secondary" : "inherit" }}>
                {showName && <Typography sx={{ fontWeight: 600 }}>{item.name}</Typography>}
                <Typography sx={{ fontWeight: showName ? 400 : 600 }}>{showSum(entry.pcs, item.pcsPerCase)}</Typography>
              </Box>
              {details && <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: "anywhere" }}>{details}</Typography>}
            </Box>
            {entry.cancelled
              ? <Typography variant="body2" color="text.secondary">Cancelled</Typography>
              : <Button className="no-print" size="small" onClick={() => setAsking(entry)}>Cancel</Button>}
          </Box>
        );
      })}
      <Dialog open={Boolean(asking)} onClose={() => setAsking(null)}>
        <DialogTitle>{allowed ? "Cancel this entry?" : "This entry cannot be cancelled"}</DialogTitle>
        <DialogContent>
          {allowed
            ? "The stock count will go back to what it was. The entry stays in the list, crossed out."
            : "Some of this stock has already gone out. Cancel the later Stock Out entry first."}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAsking(null)}>{allowed ? "Keep it" : "OK"}</Button>
          {allowed && <Button color="error" variant="contained" onClick={() => { cancelEntry(asking); setAsking(null); }}>Cancel entry</Button>}
        </DialogActions>
      </Dialog>
    </Paper>
  );
}
