export type StoredRead = { found: boolean; value?: unknown; version: string };
export interface PersistentCache {
  read(account: string, path: string): Promise<StoredRead>;
  write(
    account: string,
    path: string,
    value: unknown,
    version: string,
  ): Promise<void>;
  invalidate(account?: string, path?: string): Promise<void>;
  invalidateMatching?(account: string, prefixes: string[]): Promise<void>;
}

// Data and invalidation versions share transactions so late responses from
// another tab cannot recreate entries invalidated by logout or a mutation.
export class IndexedDbCache implements PersistentCache {
  private database?: Promise<IDBDatabase | null>;

  private open() {
    if (!this.database)
      this.database = new Promise<IDBDatabase | null>((resolve) => {
        if (typeof indexedDB === "undefined") {
          resolve(null);
          return;
        }
        try {
          const request = indexedDB.open("chefu-admin-cache-v1", 2);
          request.onupgradeneeded = () => {
            const entries = request.result.objectStoreNames.contains("entries")
              ? request.transaction!.objectStore("entries")
              : request.result.createObjectStore("entries", { keyPath: ["account", "path"] });
            if (!entries.indexNames.contains("byAge")) entries.createIndex("byAge", ["account", "savedAt"]);
            // Old entries had no timestamp and cannot satisfy the freshness policy.
            entries.clear();
            if (!request.result.objectStoreNames.contains("versions"))
              request.result.createObjectStore("versions", { keyPath: "account" });
          };
          request.onerror = () => resolve(null);
          request.onblocked = () => resolve(null);
          request.onsuccess = () => {
            request.result.onversionchange = () => request.result.close();
            resolve(request.result);
          };
        } catch {
          resolve(null);
        }
      });
    return this.database;
  }

  async read(account: string, path: string): Promise<StoredRead> {
    const miss = { found: false, version: "" };
    try {
      const db = await this.open();
      if (!db) return miss;
      return await new Promise<StoredRead>((resolve) => {
        const tx = db.transaction(["entries", "versions"], "readonly");
        const entry = tx.objectStore("entries").get([account, path]);
        const global = tx.objectStore("versions").get("*");
        const local = tx.objectStore("versions").get(account);
        tx.oncomplete = () =>
          resolve({
            found: !!entry.result,
            value: entry.result?.value,
            version: `${global.result?.version || 0}:${local.result?.version || 0}`,
          });
        tx.onerror = tx.onabort = () => resolve(miss);
      });
    } catch {
      return miss;
    }
  }

  async write(account: string, path: string, value: unknown, version: string) {
    if (!version) return;
    try {
      const db = await this.open();
      if (!db) return;
      await new Promise<void>((resolve) => {
        const tx = db.transaction(["entries", "versions"], "readwrite");
        const global = tx.objectStore("versions").get("*");
        const local = tx.objectStore("versions").get(account);
        local.onsuccess = () => {
          if (
            `${global.result?.version || 0}:${local.result?.version || 0}` ===
            version
          ) {
            const entries = tx.objectStore("entries");
            entries.put({ account, path, value, savedAt: Date.now() });
            const range = IDBKeyRange.bound([account, 0], [account, Number.MAX_SAFE_INTEGER]);
            const ageIndex = entries.index("byAge");
            const count = ageIndex.count(range);
            count.onsuccess = () => {
              let excess = count.result - 128;
              if (excess <= 0) return;
              const cursor = ageIndex.openKeyCursor(range);
              cursor.onsuccess = () => {
                if (!cursor.result || excess-- <= 0) return;
                entries.delete(cursor.result.primaryKey);
                cursor.result.continue();
              };
            };
          }
        };
        tx.oncomplete = () => resolve();
        tx.onerror = tx.onabort = () => resolve();
      });
    } catch {
      /* Storage restrictions/quota fall back to the memory cache. */
    }
  }

  async invalidateMatching(account: string, prefixes: string[]) {
    return this.invalidateEntries(account, undefined, prefixes);
  }
  async invalidate(account?: string, path?: string) {
    return this.invalidateEntries(account, path);
  }
  private async invalidateEntries(account?: string, path?: string, prefixes?: string[]) {
    try {
      const db = await this.open();
      if (!db) return;
      await new Promise<void>((resolve) => {
        const tx = db.transaction(["entries", "versions"], "readwrite");
        const versions = tx.objectStore("versions");
        const previous = versions.get(account || "*");
        previous.onsuccess = () =>
          versions.put({
            account: account || "*",
            version: (previous.result?.version || 0) + 1,
          });
        const entries = tx.objectStore("entries");
        if (!account) entries.clear();
        else if (path) entries.delete([account, path]);
        else {
          const cursor = entries.openKeyCursor(
            IDBKeyRange.bound([account, ""], [account, "\uffff"]),
          );
          cursor.onsuccess = () => {
            if (!cursor.result) return;
            const key = cursor.result.primaryKey as [string, string];
            if (!prefixes || prefixes.some((prefix) => key[1].startsWith(prefix))) entries.delete(key);
            cursor.result.continue();
          };
        }
        tx.oncomplete = () => resolve();
        tx.onerror = tx.onabort = () => resolve();
      });
    } catch {
      /* Memory invalidation still applies when storage is unavailable. */
    }
  }
}
