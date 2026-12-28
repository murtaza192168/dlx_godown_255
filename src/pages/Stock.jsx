import { useState } from "react";
import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Paper, Stack, TextField, Typography,
} from "@mui/material";
import EntryList from "../EntryList";
import NumberField from "../NumberField";
import { availableOn, balances, newestFirst, showCases, showPacking, showPcs, showQty, showSum, showWeight, split, toDay } from "../stock";
import { brand } from "../theme";

export default function Stock({ items, entries, saveEntry, cancelEntry, setToast, goEntry, goItems }) {
  const [search, setSearch] = useState("");
  const [lowOnly, setLowOnly] = useState(false);
  const [openId, setOpenId] = useState(null);
  const stock = balances(entries);
  const pcsOf = (item) => stock[item.id] || 0;
  const isLow = (item) => pcsOf(item) < item.lowCases * item.pcsPerCase || pcsOf(item) < 0;

  if (!items.length) {
    return (
      <Box sx={{ textAlign: "center", py: 6 }}>
        <Typography variant="h1" gutterBottom>Add your first item</Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          Enter each product once with its packing. After that you only record what comes in and goes out.
        </Typography>
        <Button variant="contained" size="large" onClick={goItems}>Add items</Button>
      </Box>
    );
  }

  const lowCount = items.filter(isLow).length;
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = items.filter((i) => words.every((w) => i.name.toLowerCase().includes(w)) && (!lowOnly || isLow(i)));
  const fullCases = items.reduce((sum, i) => sum + split(pcsOf(i), i.pcsPerCase).cases, 0);
  const open = items.find((i) => i.id === openId);

  return (
    <Stack spacing={2}>
      <Box>
        <Typography variant="h1">Stock in godown now</Typography>
        <Typography color="text.secondary">
          {items.length} {items.length === 1 ? "item" : "items"} · {fullCases.toLocaleString("en-IN")} full {fullCases === 1 ? "case" : "cases"}
        </Typography>
      </Box>
      <TextField label="Search item" type="search" value={search} onChange={(e) => setSearch(e.target.value)} fullWidth />
      {(lowCount > 0 || lowOnly) && (
        <Alert severity="warning" action={<Button color="inherit" onClick={() => setLowOnly(!lowOnly)}>{lowOnly ? "Show all" : "Show"}</Button>}>
          {lowCount} {lowCount === 1 ? "item is" : "items are"} running low
        </Alert>
      )}
      {!shown.length && <Typography color="text.secondary">No item found.</Typography>}
      <Paper variant="outlined">
        {shown.map((item, index) => {
          const { cases, loose } = split(pcsOf(item), item.pcsPerCase);
          return (
            <Box
              key={item.id}
              component="button"
              onClick={() => setOpenId(item.id)}
              sx={{ all: "unset", boxSizing: "border-box", cursor: "pointer", width: "100%", display: "flex", alignItems: "center", gap: 2, p: 1.75, borderTop: index ? 1 : 0, borderColor: "divider", "&:focus-visible": { outline: `3px solid ${brand.gold}` } }}
            >
              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <Typography sx={{ fontWeight: 600, fontSize: "1.05rem" }}>{item.name}</Typography>
                <Typography variant="body2" color="text.secondary">
                  1 pc = {item.weight} {item.unit}
                </Typography>
                {isLow(item) && <Typography variant="body2" color="error" sx={{ fontWeight: 600 }}>{pcsOf(item) < 0 ? "Below zero: check entries" : "Running low"}</Typography>}
              </Box>
              <Box sx={{ textAlign: "right", flex: "none" }}>
                <Typography sx={{ fontWeight: 700, fontSize: "1.1rem", color: isLow(item) ? brand.out : brand.ink }}>{showCases(cases)} × {showPcs(item.pcsPerCase)}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {loose !== 0 && `+ ${showPcs(loose)} `}= {showPcs(pcsOf(item))}
                </Typography>
                <Typography variant="body2" color="text.secondary">{showWeight(item, pcsOf(item))}</Typography>
              </Box>
            </Box>
          );
        })}
      </Paper>
      {open && (
        <ItemDialog
          key={open.id} item={open} pcs={pcsOf(open)} items={items} entries={entries}
          saveEntry={saveEntry} cancelEntry={cancelEntry} setToast={setToast}
          goEntry={goEntry} onClose={() => setOpenId(null)}
        />
      )}
    </Stack>
  );
}

function ItemDialog({ item, pcs, items, entries, saveEntry, cancelEntry, setToast, goEntry, onClose }) {
  const [counting, setCounting] = useState(false);
  const now = split(pcs, item.pcsPerCase);
  const [cases, setCases] = useState(String(Math.max(0, now.cases)));
  const [loose, setLoose] = useState(String(Math.max(0, now.loose)));
  const history = entries.filter((e) => e.itemId === item.id).sort(newestFirst);
  const counted = Number(cases) * item.pcsPerCase + Number(loose);
  const diff = counted - pcs;
  const today = toDay();
  const blocked = diff < 0 && availableOn(entries, item.id, today) < -diff;

  function saveCount() {
    if (diff && !saveEntry({ itemId: item.id, type: diff > 0 ? "in" : "out", pcs: Math.abs(diff), date: today, reason: "count" })) return;
    setToast({ key: Date.now(), text: diff ? "Count corrected" : "Count matches. Nothing to change." });
    setCounting(false);
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ pb: 0.5 }}>{item.name}</DialogTitle>
      <DialogContent>
        <Typography color="text.secondary">1 case = {showPacking(item)} = {showWeight(item, item.pcsPerCase)}</Typography>
        <Typography sx={{ fontSize: "1.6rem", fontWeight: 700, mt: 1.5 }}>{showQty(pcs, item.pcsPerCase)}</Typography>
        <Typography color="text.secondary" sx={{ mb: 2 }}>{showSum(pcs, item.pcsPerCase)} · {showWeight(item, pcs)}</Typography>
        {counting ? (
          <Stack spacing={2} sx={{ mb: 3 }}>
            <Typography>Count the stock in the godown and enter what is really there.</Typography>
            <Stack direction="row" spacing={1.5}>
              <NumberField label="Full cases" value={cases} onChange={setCases} fullWidth />
              <NumberField label="Loose pieces" value={loose} onChange={setLoose} fullWidth />
            </Stack>
            {diff !== 0 && !blocked && (
              <Alert severity="info">{showQty(Math.abs(diff), item.pcsPerCase)} {diff > 0 ? "more" : "less"} than the app shows. This will be recorded as a correction.</Alert>
            )}
            {blocked && <Alert severity="error">There are Stock Out entries with a later date. Check those first.</Alert>}
            <Stack direction="row" spacing={1.5}>
              <Button onClick={() => setCounting(false)}>Back</Button>
              <Button variant="contained" onClick={saveCount} disabled={blocked}>Save count</Button>
            </Stack>
          </Stack>
        ) : (
          <Stack direction="row" spacing={1} useFlexGap sx={{ mb: 3, flexWrap: "wrap" }}>
            <Button variant="contained" onClick={() => goEntry(item.id)}>Record in / out</Button>
            <Button variant="outlined" onClick={() => setCounting(true)}>Correct the count</Button>
          </Stack>
        )}
        <Typography variant="h2" sx={{ mb: 1 }}>History</Typography>
        {history.length
          ? <EntryList list={history} items={items} entries={entries} cancelEntry={cancelEntry} showDate showName={false} />
          : <Typography color="text.secondary">No entries yet.</Typography>}
      </DialogContent>
      <DialogActions><Button onClick={onClose}>Close</Button></DialogActions>
    </Dialog>
  );
}
