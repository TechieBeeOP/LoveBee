import type { Song } from "./types";

export type MetaRec = Omit<Song, "coverUrl"> & { cover?: Blob };
const NAME = "beemusic";

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(NAME, 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore("meta", { keyPath: "id" });
      r.result.createObjectStore("audio");
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
const done = (tx: IDBTransaction) =>
  new Promise<void>((res, rej) => {
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
    tx.onabort = () => rej(tx.error);
  });
const req = <T>(r: IDBRequest<T>) =>
  new Promise<T>((res, rej) => {
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });

export async function dbAll(): Promise<MetaRec[]> {
  const db = await open();
  return req(db.transaction("meta").objectStore("meta").getAll() as IDBRequest<MetaRec[]>);
}
export async function dbPut(meta: MetaRec, audio: Blob) {
  const db = await open();
  const tx = db.transaction(["meta", "audio"], "readwrite");
  tx.objectStore("meta").put(meta);
  tx.objectStore("audio").put(audio, meta.id);
  await done(tx);
}
export async function dbAudio(id: string): Promise<Blob | undefined> {
  const db = await open();
  return req(db.transaction("audio").objectStore("audio").get(id) as IDBRequest<Blob | undefined>);
}
export async function dbDelete(id: string) {
  const db = await open();
  const tx = db.transaction(["meta", "audio"], "readwrite");
  tx.objectStore("meta").delete(id);
  tx.objectStore("audio").delete(id);
  await done(tx);
}
export function dbDrop(): Promise<void> {
  return new Promise((res) => {
    const r = indexedDB.deleteDatabase(NAME);
    r.onsuccess = r.onerror = r.onblocked = () => res();
  });
}
