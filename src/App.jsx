import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert, AppBar, BottomNavigation, BottomNavigationAction, Box, Button, CircularProgress, Container,
  Paper, Snackbar, Toolbar, Typography,
} from "@mui/material";
import WarehouseIcon from "@mui/icons-material/WarehouseOutlined";
import SwapVertIcon from "@mui/icons-material/SwapVert";
import TableIcon from "@mui/icons-material/TableChartOutlined";
import ListIcon from "@mui/icons-material/Inventory2Outlined";
import openStore, { newId } from "./store";
import { byName } from "./stock";
import { brand } from "./theme";
import Login from "./pages/Login";
import Stock from "./pages/Stock";
import Entry from "./pages/Entry";
import Sheet from "./pages/Sheet";
import Items from "./pages/Items";

const TABS = [
  { id: "stock", label: "Stock", icon: <WarehouseIcon /> },
  { id: "entry", label: "In / Out", icon: <SwapVertIcon /> },
  { id: "sheet", label: "Sheet", icon: <TableIcon /> },
  { id: "items", label: "Items", icon: <ListIcon /> },
];

const NOTICE = {
  demo: "Practice copy with sample stock. Nothing you enter here is kept.",
  local: "Saved on this device only. Connect the cloud to share it with other phones.",
};

const explain = (error) =>
  error?.code === "permission-denied"
    ? "This login is not allowed to see the godown. Ask the owner to add it."
    : `Could not save or load: ${error?.message || error}`;

export default function App() {
  const [store, setStore] = useState(null);
  const [user, setUser] = useState(undefined); // undefined = still checking
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);
  const [tab, setTab] = useState("stock");
  const [entryItem, setEntryItem] = useState(null);

  useEffect(() => {
    let stop = () => {};
    let gone = false;
    openStore()
      .then((opened) => {
        if (gone) return;
        setStore(opened);
        stop = opened.onUser(setUser);
      })
      .catch((e) => setError(explain(e)));
    return () => {
      gone = true;
      stop();
    };
  }, []);

  useEffect(() => {
    if (!store || !user) return undefined;
    const stop = store.subscribe(setData, (e) => setError(explain(e)));
    return () => {
      stop();
      setData(null);
      setError("");
    };
  }, [store, user]);

  const items = useMemo(
    () => Object.values(data?.items || {}).filter((i) => !i.hidden).sort(byName),
    [data]
  );
  const entries = useMemo(() => Object.values(data?.entries || {}), [data]);

  /** Runs a save; returns false and shows why if this device refused it. */
  const attempt = useCallback((action) => {
    try {
      action();
      return true;
    } catch (e) {
      setError(explain(e));
      return false;
    }
  }, []);

  const saveItem = (item) => {
    const row = { ...item, id: item.id || newId() };
    return attempt(() => store.saveItem(row)) && row;
  };
  const saveEntry = (entry) => {
    const row = { party: "", note: "", ...entry, id: newId(), at: Date.now(), by: user.email || "" };
    return attempt(() => store.saveEntry(row)) && row;
  };
  const cancelEntry = (entry) =>
    attempt(() => store.saveEntry({ ...entry, cancelled: { at: Date.now(), by: user.email || "" } }));

  if (store && user === null) return <Login store={store} />;

  const goEntry = (itemId) => {
    setEntryItem(itemId);
    setTab("entry");
    window.scrollTo(0, 0);
  };
  const shared = { items, entries, saveItem, saveEntry, cancelEntry, setToast };

  return (
    <Box sx={{ pb: "calc(84px + env(safe-area-inset-bottom))", "@media print": { pb: 0 } }}>
      <AppBar position="sticky" elevation={0} className="no-print">
        <Toolbar sx={{ gap: 1 }}>
          <Box sx={{ flexGrow: 1 }}>
            <Typography component="p" sx={{ fontWeight: 700, fontSize: "1.2rem", lineHeight: 1.2 }}>
              Godown <Box component="span" sx={{ color: brand.gold }}>255</Box>
            </Typography>
            <Typography component="p" sx={{ fontSize: ".85rem", opacity: 0.85 }}>Kasai Mohallah</Typography>
          </Box>
          {data?.waiting && <Typography sx={{ fontSize: ".85rem" }}>Sending…</Typography>}
          {store?.signOut && <Button color="inherit" onClick={store.signOut}>Log out</Button>}
        </Toolbar>
      </AppBar>
      {store && NOTICE[store.mode] && (
        <Box className="no-print" sx={{ bgcolor: brand.gold, color: brand.ink, px: 2, py: 0.75, textAlign: "center", fontSize: ".9rem" }}>
          {NOTICE[store.mode]}
        </Box>
      )}

      <Container maxWidth="md" component="main" sx={{ py: 2.5, "@media print": { p: 0, maxWidth: "none" } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError("")}>{error}</Alert>}
        {!data && !error && <Box sx={{ textAlign: "center", py: 8 }}><CircularProgress /></Box>}
        {data && tab === "stock" && <Stock {...shared} goEntry={goEntry} goItems={() => setTab("items")} />}
        {data && tab === "entry" && <Entry key={entryItem} {...shared} startItem={entryItem} goItems={() => setTab("items")} />}
        {data && tab === "sheet" && <Sheet {...shared} canExport={store.mode !== "demo"} />}
        {data && tab === "items" && <Items {...shared} />}
      </Container>

      <Paper className="no-print" square sx={{ position: "fixed", insetInline: 0, bottom: 0, zIndex: 10, borderTop: 1, borderColor: "divider", pb: "env(safe-area-inset-bottom)" }}>
        <BottomNavigation
          showLabels
          value={tab}
          onChange={(_, next) => {
            setEntryItem(null);
            setTab(next);
            window.scrollTo(0, 0);
          }}
          sx={{ height: 66, maxWidth: 600, mx: "auto", "& .MuiBottomNavigationAction-label": { fontSize: ".85rem !important" }, "& .Mui-selected": { fontWeight: 700 } }}
        >
          {TABS.map(({ id, label, icon }) => <BottomNavigationAction key={id} value={id} label={label} icon={icon} />)}
        </BottomNavigation>
      </Paper>

      <Snackbar
        open={Boolean(toast)}
        key={toast?.key}
        autoHideDuration={6000}
        onClose={(_, reason) => reason !== "clickaway" && setToast(null)}
        message={toast?.text}
        action={toast?.undo && (
          <Button size="small" sx={{ color: brand.gold }} onClick={() => { toast.undo(); setToast(null); }}>Undo</Button>
        )}
        className="no-print"
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
      />
    </Box>
  );
}
