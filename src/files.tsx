/* Attached files are kept in this browser (IndexedDB). There is no backend yet. */
import { useEffect, useState } from "react";

function run<T>(mode: IDBTransactionMode, action: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("caploop-files", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("files");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction("files", mode);
      const request = action(tx.objectStore("files"));
      tx.oncomplete = () => { db.close(); resolve(request.result); };
      tx.onerror = tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}

export const saveFile = (id: string, file: File) => run("readwrite", (s) => s.put(file, id));
export const clearFiles = () => run("readwrite", (s) => s.clear());
const readFile = (id: string) => run<File | undefined>("readonly", (s) => s.get(id));

export const SAVE_ERROR = "The file could not be saved in this browser.";

/* File name with View (PDF) and Download links */
export function FileLinks({ id, name }: { id: string; name?: string }) {
  const [url, setUrl] = useState("");
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let made = "";
    let live = true;
    setUrl("");
    setMissing(false);
    if (!name) return;
    readFile(id)
      .then((file) => {
        if (!live) return;
        if (!file || file.name !== name) return setMissing(true);
        // only PDFs open in the browser; the type comes from the extension, not from the upload
        const type = /\.pdf$/i.test(name) ? "application/pdf" : "application/octet-stream";
        made = URL.createObjectURL(new Blob([file], { type }));
        setUrl(made);
      })
      .catch(() => live && setMissing(true));
    return () => { live = false; if (made) URL.revokeObjectURL(made); };
  }, [id, name]);

  if (!name) return <span className="note">No file attached</span>;
  return (
    <span className="files">
      <span>{name}</span>
      {url && /\.pdf$/i.test(name) && <a className="lnk" href={url} target="_blank" rel="noreferrer">View</a>}
      {url && <a className="lnk" href={url} download={name}>Download</a>}
      {missing && <span className="note">Not stored in this browser. Submit it again.</span>}
    </span>
  );
}
