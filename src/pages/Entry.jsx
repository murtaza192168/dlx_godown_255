import { useState } from "react";
import {
  Alert, Autocomplete, Box, Button, Paper, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography,
} from "@mui/material";
import EntryList from "../EntryList";
import NumberField from "../NumberField";
import { availableOn, balances, newestFirst, showDay, showPacking, showPcs, showQty, showWeight, toDay } from "../stock";
import { brand } from "../theme";

export default function Entry({ items, entries, saveEntry, cancelEntry, setToast, startItem, goItems }) {
  const [type, setType] = useState("in");
  const [itemId, setItemId] = useState(startItem);
  const [pickedDate, setDate] = useState(null); // null = today, even if left open overnight
  const [cases, setCases] = useState("");
  const [loose, setLoose] = useState("");
  const [party, setParty] = useState("");
  const [note, setNote] = useState("");

  const today = toDay();
  const date = pickedDate || today;
  const isIn = type === "in";
  const item = items.find((i) => i.id === itemId) || null;
  const pcs = item ? Number(cases) * item.pcsPerCase + Number(loose) : 0;
  const now = item ? balances(entries)[item.id] || 0 : 0;
  const available = item ? Math.max(0, availableOn(entries, item.id, date)) : 0;
  const tooMuch = item && !isIn && pcs > available;
  const badDate = date > today;
  const parties = [...new Set(entries.filter((e) => e.type === type && e.party).map((e) => e.party))].sort();
  const dayList = entries.filter((e) => e.date === date).sort(newestFirst);
  const colour = isIn ? "success" : "error";

  function submit(event) {
    event.preventDefault();
    if (!item || !pcs || tooMuch || badDate) return;
    const saved = saveEntry({ itemId: item.id, type, date, pcs, party: party.trim(), note: note.trim() });
    if (!saved) return;
    setToast({
      key: saved.id,
      text: `Saved: ${showQty(pcs, item.pcsPerCase)} ${isIn ? "in" : "out"}, ${item.name}`,
      undo: () => cancelEntry(saved),
    });
    // Keep date and party: a delivery usually has several items.
    setItemId(null);
    setCases("");
    setLoose("");
    setNote("");
  }

  if (!items.length) {
    return (
      <Alert severity="info" action={<Button color="inherit" onClick={goItems}>Add items</Button>}>
        Add your items first, then record stock here.
      </Alert>
    );
  }

  return (
    <Stack spacing={3}>
      <Stack component="form" spacing={2} onSubmit={submit}>
        <Typography variant="h1">Record stock</Typography>
        <ToggleButtonGroup exclusive fullWidth value={type} onChange={(_, next) => next && setType(next)} aria-label="Stock in or out">
          <ToggleButton value="in" color="success" sx={{ py: 1.5, fontSize: "1.05rem", "&.Mui-selected, &.Mui-selected:hover": { bgcolor: brand.in, color: "#fff" } }}>Stock IN</ToggleButton>
          <ToggleButton value="out" color="error" sx={{ py: 1.5, fontSize: "1.05rem", "&.Mui-selected, &.Mui-selected:hover": { bgcolor: brand.out, color: "#fff" } }}>Stock OUT</ToggleButton>
        </ToggleButtonGroup>

        <TextField
          label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value === today ? null : e.target.value)}
          error={badDate} helperText={badDate ? "This date has not come yet" : undefined}
          slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: today } }}
        />
        <Autocomplete
          options={items} value={item} onChange={(_, next) => setItemId(next?.id ?? null)}
          getOptionLabel={(i) => i.name} getOptionKey={(i) => i.id} isOptionEqualToValue={(a, b) => a.id === b.id}
          renderOption={({ key, ...props }, i) => (
            <Box component="li" key={key} {...props}>
              <span>{i.name}<Typography variant="body2" color="text.secondary">{showPacking(i)}</Typography></span>
            </Box>
          )}
          renderInput={(params) => (
            <TextField {...params} label="Item" helperText={item ? `1 case = ${showPacking(item)}. In godown now: ${showQty(now, item.pcsPerCase)}` : "Type a few letters to find it"} />
          )}
        />
        <Stack direction="row" spacing={1.5}>
          <NumberField label="No. of cases" value={cases} onChange={setCases} fullWidth />
          <NumberField label="Loose pieces" value={loose} onChange={setLoose} fullWidth />
        </Stack>
        <Autocomplete
          freeSolo options={parties} inputValue={party} onInputChange={(_, next) => setParty(next)}
          renderInput={(params) => <TextField {...params} label={isIn ? "Came from (optional)" : "Sent to (optional)"} />}
        />
        <TextField label="Bill no. or note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />

        {pcs > 0 && !tooMuch && (
          <Paper sx={{ p: 1.5, bgcolor: isIn ? brand.inSoft : brand.outSoft }}>
            <Typography sx={{ fontWeight: 600 }}>
              {showQty(pcs, item.pcsPerCase)} {isIn ? "in" : "out"} = {showPcs(pcs)} · {showWeight(item, pcs)}
            </Typography>
            <Typography>Godown will have {showQty(now + (isIn ? pcs : -pcs), item.pcsPerCase)}</Typography>
          </Paper>
        )}
        {tooMuch && (
          <Alert severity="error">
            Only {showQty(available, item.pcsPerCase)} can go out{date === today ? "" : ` on ${showDay(date)}`}. Please check the number.
          </Alert>
        )}
        <Button type="submit" size="large" variant="contained" color={colour} disabled={!pcs || tooMuch || badDate} sx={{ py: 1.5 }}>
          Save stock {isIn ? "IN" : "OUT"}
        </Button>
      </Stack>

      <Box>
        <Typography variant="h2" sx={{ mb: 1 }}>{date === today ? "Today’s entries" : `Entries on ${showDay(date)}`}</Typography>
        {dayList.length
          ? <EntryList list={dayList} items={items} entries={entries} cancelEntry={cancelEntry} />
          : <Typography color="text.secondary">Nothing recorded yet.</Typography>}
      </Box>
    </Stack>
  );
}
