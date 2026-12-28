import { useState } from "react";
import {
  Alert, Autocomplete, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Paper, Stack,
  TextField, Typography,
} from "@mui/material";
import NumberField from "../NumberField";
import productNames from "../data/productNames.json";
import { showPacking, showQty, showWeight, toDay } from "../stock";

export default function Items({ items, entries, saveItem, saveEntry, setToast }) {
  const [editing, setEditing] = useState(null);
  return (
    <Stack spacing={2}>
      <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}>
        <Typography variant="h1">Items</Typography>
        <Button variant="contained" onClick={() => setEditing({})}>Add item</Button>
      </Stack>
      <Typography color="text.secondary">
        One line for each product and packing. If the same product comes in two case sizes, add it twice.
      </Typography>
      {items.length > 0 && (
        <Paper variant="outlined">
          {items.map((item, index) => (
            <Box key={item.id} sx={{ display: "flex", alignItems: "center", gap: 1, p: 1.5, borderTop: index ? 1 : 0, borderColor: "divider" }}>
              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <Typography sx={{ fontWeight: 600 }}>{item.name}</Typography>
                <Typography variant="body2" color="text.secondary">
                  1 case = {showPacking(item)}{item.lowCases ? ` · Warn below ${item.lowCases} cases` : ""}
                </Typography>
              </Box>
              <Button aria-label={`Edit ${item.name}`} onClick={() => setEditing(item)}>Edit</Button>
            </Box>
          ))}
        </Paper>
      )}
      {editing && (
        <ItemForm
          item={editing} items={items} entries={entries} saveItem={saveItem} saveEntry={saveEntry}
          setToast={setToast} onClose={() => setEditing(null)}
        />
      )}
    </Stack>
  );
}

function ItemForm({ item, items, entries, saveItem, saveEntry, setToast, onClose }) {
  const isNew = !item.id;
  const [name, setName] = useState(item.name || "");
  const [pcsPerCase, setPcsPerCase] = useState(String(item.pcsPerCase || ""));
  const [weight, setWeight] = useState(String(item.weight || ""));
  const [unit, setUnit] = useState(item.unit || "g");
  const [lowCases, setLowCases] = useState(String(item.lowCases || ""));
  const [cases, setCases] = useState("");
  const [loose, setLoose] = useState("");

  // Changing the case size later would silently change every old count.
  const used = !isNew && entries.some((e) => e.itemId === item.id && !e.cancelled);
  const draft = { ...item, name: name.trim(), pcsPerCase: Number(pcsPerCase), weight: Number(weight), unit, lowCases: Number(lowCases) };
  const ready = draft.name && draft.pcsPerCase > 0 && draft.weight > 0;
  const duplicate = items.some(
    (i) => i.id !== item.id && i.name.toLowerCase() === draft.name.toLowerCase()
      && i.pcsPerCase === draft.pcsPerCase && i.weight === draft.weight && i.unit === unit
  );
  const opening = Number(cases) * draft.pcsPerCase + Number(loose);

  function submit(event) {
    event.preventDefault();
    if (!ready || duplicate) return;
    const saved = saveItem(draft);
    if (!saved) return;
    if (opening) saveEntry({ itemId: saved.id, type: "in", date: toDay(), pcs: opening, reason: "opening" });
    setToast({ key: Date.now(), text: `Saved: ${saved.name}` });
    onClose();
  }

  function remove() {
    if (saveItem({ ...item, hidden: true })) onClose();
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={submit}>
        <DialogTitle>{isNew ? "Add item" : "Edit item"}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Autocomplete
              freeSolo options={productNames} inputValue={name} onInputChange={(_, next) => setName(next)}
              renderInput={(params) => <TextField {...params} label="Product name" />}
            />
            <NumberField label="Pieces in 1 case" value={pcsPerCase} onChange={setPcsPerCase} disabled={used}
              helperText={used ? "Cannot change after entries are made. For a new case size, add a new item." : undefined} />
            <Stack direction="row" spacing={1.5}>
              <NumberField decimal label="Weight of 1 piece" value={weight} onChange={setWeight} fullWidth />
              <TextField select label="Unit" value={unit} onChange={(e) => setUnit(e.target.value)} sx={{ minWidth: 100 }}>
                {["g", "kg", "ml", "L"].map((u) => <MenuItem key={u} value={u}>{u}</MenuItem>)}
              </TextField>
            </Stack>
            {ready && <Typography color="text.secondary">1 full case = {showWeight(draft, draft.pcsPerCase)}</Typography>}
            {isNew && (
              <Box>
                <Typography sx={{ mb: 1.5, fontWeight: 600 }}>Already in the godown today</Typography>
                <Stack direction="row" spacing={1.5}>
                  <NumberField label="Full cases" value={cases} onChange={setCases} fullWidth />
                  <NumberField label="Loose pieces" value={loose} onChange={setLoose} fullWidth />
                </Stack>
                {ready && opening > 0 && <Typography color="text.secondary" sx={{ mt: 1 }}>Starting stock: {showQty(opening, draft.pcsPerCase)}</Typography>}
              </Box>
            )}
            <NumberField label="Low stock warning" value={lowCases} onChange={setLowCases} helperText="Optional. Warns you when there are fewer cases than this." />
            {duplicate && <Alert severity="error">This item with the same packing is already in the list.</Alert>}
            {!isNew && !used && <Button color="error" onClick={remove} sx={{ alignSelf: "flex-start" }}>Remove this item</Button>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Close</Button>
          <Button type="submit" variant="contained" disabled={!ready || duplicate}>Save item</Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
