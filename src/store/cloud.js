// Shared storage in Firebase, so every phone sees the same stock.
//
// Collection "books" has one document for the item list and one per month of
// entries ("2026-12"). Each holds rows: { [id]: JSON text }. Keeping a month in
// one document means opening the app reads a handful of documents, not thousands,
// and JSON text keeps it clear of Firestore's per-document index limit.
import { initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";
import {
  collection, connectFirestoreEmulator, doc, initializeFirestore, onSnapshot,
  persistentLocalCache, persistentMultipleTabManager, setDoc,
} from "firebase/firestore";

export default function cloudStore(config) {
  const app = initializeApp(config);
  const auth = getAuth(app);
  const db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  });
  if (import.meta.env.VITE_EMULATOR) {
    connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
    connectFirestoreEmulator(db, "127.0.0.1", 8080);
  }

  let fail = () => {};
  // Not awaited: with no signal the entry is kept on the phone and sent later.
  function save(book, row) {
    setDoc(doc(db, "books", book), { rows: { [row.id]: JSON.stringify(row) } }, { merge: true }).catch((e) => fail(e));
  }

  return {
    mode: "cloud",
    subscribe(onData, onError) {
      fail = onError;
      return onSnapshot(collection(db, "books"), { includeMetadataChanges: true }, (snap) => {
        // An empty first answer from the phone's own cache is not "no stock".
        if (snap.empty && snap.metadata.fromCache) return;
        const data = { items: {}, entries: {}, waiting: snap.metadata.hasPendingWrites };
        snap.forEach((d) => {
          const target = d.id === "items" ? data.items : data.entries;
          for (const [id, text] of Object.entries(d.data().rows)) target[id] = JSON.parse(text);
        });
        onData(data);
      }, onError);
    },
    saveItem: (item) => save("items", item),
    saveEntry: (entry) => save(entry.date.slice(0, 7), entry),
    onUser: (callback) => onAuthStateChanged(auth, callback),
    signIn: (email, password) => signInWithEmailAndPassword(auth, email, password),
    signOut: () => signOut(auth),
  };
}
