/* Stockage des albums et photos DANS le téléphone (IndexedDB).
 * Rien n'est envoyé sur Internet. */
const DB_NAME = "nadmemorio";
const DB_VERSION = 2;   // v2 : ajout des calendriers de l'Avent (les albums ne sont pas touchés)
let dbPromise;

const req = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const done = (t) => new Promise((res, rej) => { t.oncomplete = () => res(); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); });
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

function open() {
  if (!dbPromise) {
    dbPromise = new Promise((res, rej) => {
      const r = indexedDB.open(DB_NAME, DB_VERSION);
      // ⚠ Migrations UNIQUEMENT additives : on ne supprime jamais un magasin existant.
      r.onupgradeneeded = () => {
        const db = r.result;
        if (!db.objectStoreNames.contains("albums")) db.createObjectStore("albums", { keyPath: "id" });
        if (!db.objectStoreNames.contains("photos")) {
          const photos = db.createObjectStore("photos", { keyPath: "id" });
          photos.createIndex("album", "albumId");
        }
        if (!db.objectStoreNames.contains("calendars")) db.createObjectStore("calendars", { keyPath: "id" });
      };
      r.onsuccess = () => {
        const db = r.result;
        db.onversionchange = () => db.close();   // laisse une nouvelle version du jeu se mettre à jour
        res(db);
      };
      r.onerror = () => rej(r.error);
    });
  }
  return dbPromise;
}

/** Liste des albums avec nombre de photos et photo de couverture. */
export async function listAlbums() {
  const db = await open();
  const t = db.transaction(["albums", "photos"]);
  const albums = await req(t.objectStore("albums").getAll());
  const idx = t.objectStore("photos").index("album");
  await Promise.all(albums.map(async (a) => {
    a.count = await req(idx.count(a.id));
    const first = await req(idx.get(a.id));
    a.cover = first ? first.blob : null;
  }));
  return albums.sort((x, y) => x.created - y.created);
}

export async function getAlbum(id) {
  const db = await open();
  return req(db.transaction("albums").objectStore("albums").get(id));
}

export async function createAlbum(name) {
  const db = await open();
  const album = { id: uid(), name, created: Date.now() };
  const t = db.transaction("albums", "readwrite");
  t.objectStore("albums").put(album);
  await done(t);
  return album;
}

export async function renameAlbum(id, name) {
  const db = await open();
  const t = db.transaction("albums", "readwrite");
  const store = t.objectStore("albums");
  const a = await req(store.get(id));
  if (a) { a.name = name; store.put(a); }
  await done(t);
}

export async function deleteAlbum(id) {
  const db = await open();
  const t = db.transaction(["albums", "photos"], "readwrite");
  t.objectStore("albums").delete(id);
  const keys = await req(t.objectStore("photos").index("album").getAllKeys(id));
  keys.forEach((k) => t.objectStore("photos").delete(k));
  await done(t);
}

export async function getPhotos(albumId) {
  const db = await open();
  const list = await req(db.transaction("photos").objectStore("photos").index("album").getAll(albumId));
  return list.sort((a, b) => a.added - b.added);
}

export async function addPhoto(albumId, blob) {
  const db = await open();
  const t = db.transaction("photos", "readwrite");
  const photo = { id: uid(), albumId, blob, added: Date.now() + Math.random() };
  t.objectStore("photos").put(photo);
  await done(t);
  return photo;
}

export async function deletePhoto(id) {
  const db = await open();
  const t = db.transaction("photos", "readwrite");
  t.objectStore("photos").delete(id);
  await done(t);
}

/* ---------- Calendriers de l'Avent ---------- */
export async function listCalendars() {
  const db = await open();
  const list = await req(db.transaction("calendars").objectStore("calendars").getAll());
  return list.sort((a, b) => a.created - b.created);
}
export async function getCalendar(id) {
  const db = await open();
  return req(db.transaction("calendars").objectStore("calendars").get(id));
}
export async function saveCalendar(cal) {
  const db = await open();
  const t = db.transaction("calendars", "readwrite");
  t.objectStore("calendars").put(cal);
  await done(t);
}
export async function deleteCalendar(id) {
  const db = await open();
  const t = db.transaction("calendars", "readwrite");
  t.objectStore("calendars").delete(id);
  await done(t);
}
export const newId = uid;

/** Demande au téléphone de ne pas effacer les photos pour libérer de la place. */
export function askPersistence() {
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (_) {}
}
