// Saves in this browser only. Used until the cloud is connected, and for the demo.
import sample from "./sample";

const KEY = "godown255";

export default function localStore() {
  const demo = Boolean(import.meta.env.VITE_DEMO);
  let data = demo ? sample() : { items: {}, entries: {} };
  if (!demo) {
    const saved = localStorage.getItem(KEY);
    if (saved) data = JSON.parse(saved);
  }
  let notify = () => {};

  function save(kind, row) {
    const next = { ...data, [kind]: { ...data[kind], [row.id]: row } };
    // If the phone refuses to save, this throws and the screen says so.
    if (!demo) localStorage.setItem(KEY, JSON.stringify(next));
    data = next;
    notify();
  }

  return {
    mode: demo ? "demo" : "local",
    subscribe(onData) {
      notify = () => onData({ ...data, waiting: false });
      const reload = (event) => {
        if (demo || event.key !== KEY || !event.newValue) return;
        data = JSON.parse(event.newValue);
        notify();
      };
      window.addEventListener("storage", reload);
      notify();
      return () => window.removeEventListener("storage", reload);
    },
    saveItem: (item) => save("items", item),
    saveEntry: (entry) => save("entries", entry),
    onUser(callback) {
      callback({ email: "" });
      return () => {};
    },
  };
}
