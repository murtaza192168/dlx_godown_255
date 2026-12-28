import firebaseConfig from "../data/firebaseConfig";
import localStore from "./local";

// The cloud code is only downloaded when it is used.
export default async function openStore() {
  const config = import.meta.env.VITE_EMULATOR ? { projectId: "demo-godown", apiKey: "demo" } : firebaseConfig;
  if (!config || import.meta.env.VITE_DEMO) return localStore();
  const { default: cloudStore } = await import("./cloud");
  return cloudStore(config);
}

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
