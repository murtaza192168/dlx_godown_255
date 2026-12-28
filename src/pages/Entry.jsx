import { useState } from "react";
import {
  Alert, Autocomplete, Box, Button, Paper, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography,
} from "@mui/material";
import EntryList from "../EntryList";
import NumberField from "../NumberField";
import { availableOn, balances, newestFirst, showDay, showPacking, showQty, showSum, showWeight, toDay, withPacking } from "../stock";
import { brand } from "../theme";

export default function Entry({ items, entries, saveItem, saveEntry, cancelEntry, setToast, startItem, goItems }) {
  const [type, setType] = useState("in");
  const [itemId, setItemId] = useState(startItem);
  const [pickedDate, setDate] = useState(null); // null = today, even if left open overnight
  const [cases, setCases] = useState("");
  const [perCase, setPerCase] = useState(() => String(items.find((i) => i.id === startItem)?.pcsPerCase || ""));
  const [loose, setLoose] = useState("");
  const [party, setParty] = useState("");
  const [note, setNote] = useState("");

  const today = toDay();
  const date = pickedDate || today;
  const isIn = type === "in";
  const picked = items.find((i) => i.id === itemId) || null;
  const size = Number(perCase);
  // Cartons of another size are counted as their own item, so "cases" always means one size.
  const listed = picked && withPacking(items, picked, size);
  const item = picked && size > 0 ? listed || { ...picked, id: undefined, pcsPerCase: size, lowCases: 0 } : null;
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
    const target = listed || saveItem(item);
    if (!target) return;
    const saved = saveEntry({ itemId: target.id, type, date, pcs, party: party.trim(), note: note.trim() });
    if (!saved) return;
    setToast({
      key: saved.id,
      text: `Saved: ${showQty(pcs, item.pcsPerCase)} ${isIn ? "in" : "out"}, ${item.name}`,
      undo: () => cancelEntry(saved),
    });
    // Keep date and party: a delivery usually has several items.
    setItemId(null);
    setPerCase("");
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
          options={items} value={picked}
          onChange={(_, next) => {
            setItemId(next?.id ?? null);
            setPerCase(String(next?.pcsPerCase || ""));
          }}
          getOptionLabel={(i) => i.name} getOptionKey={(i) => i.id} isOptionEqualToValue={(a, b) => a.id === b.id}
          renderOption={({ key, ...props }, i) => (
            <Box component="li" key={key} {...props}>
              <span>{i.name}<Typography variant="body2" color="text.secondary">{showPacking(i)}</Typography></span>
            </Box>
          )}
          renderInput={(params) => (
            <TextField {...params} label="Item" helperText={item ? `In godown now: ${showSum(now, item.pcsPerCase)}` : "Type a few letters to find it"} />
          )}
        />
        <Box sx={{ display: "grid", gridTemplateColumns: "1fr 20px 1fr", gap: 1, alignItems: "center", "& .sign": { textAlign: "center", fontSize: "1.5rem", fontWeight: 700 } }}>
          <NumberField label="No. of cases" value={cases} onChange={setCases} />
          <span className="sign">×</span>
          <NumberField label="Pcs in 1 case" value={perCase} onChange={setPerCase} disabled={!picked} />
          <NumberField label="+ Loose pcs" value={loose} onChange={setLoose} />
          <span className="sign">=</span>
          <Box sx={{ pl: 1 }}>
            <Typography variant="body2" color="text.secondary">Total pieces</Typography>
            <Typography sx={{ fontSize: "1.4rem", fontWeight: 700, lineHeight: 1.2 }}>{pcs.toLocaleString("en-IN")}</Typography>
          </Box>
        </Box>
        {item && !listed && (
          <Alert severity={isIn ? "info" : "warning"}>
            {isIn
              ? `New case size for ${item.name}. It will be counted separately from the other size.`
              : `There are no cases of ${size} pcs of ${item.name} in the godown.`}
          </Alert>
        )}
        <Autocomplete
          freeSolo options={parties} inputValue={party} onInputChange={(_, next) => setParty(next)}
          renderInput={(params) => <TextField {...params} label={isIn ? "Came from (optional)" : "Sent to (optional)"} />}
        />
        <TextField label="Bill no. or note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />

        {pcs > 0 && !tooMuch && (
          <Paper sx={{ p: 1.5, bgcolor: isIn ? brand.inSoft : brand.outSoft }}>
            <Typography sx={{ fontWeight: 600 }}>
              {isIn ? "IN" : "OUT"}: {showSum(pcs, item.pcsPerCase)} · {showWeight(item, pcs)}
            </Typography>
            <Typography>Godown will have {showSum(now + (isIn ? pcs : -pcs), item.pcsPerCase)}</Typography>
          </Paper>
        )}
        {tooMuch && listed && (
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
