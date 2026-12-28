(function (root) {
  'use strict';

  const DB_NAME = 'car-buddy-db';
  const DB_VERSION = 1;
  const STORES = ['kv', 'scans', 'trips'];
  const LS_PREFIX = 'cb-v2-';

  let dbPromise = null;
  let usingFallback = false;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve) => {
      if (!root.indexedDB) {
        usingFallback = true;
        resolve(null);
        return;
      }
      try {
        const req = root.indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          STORES.forEach((name) => {
            if (!db.objectStoreNames.contains(name)) {
              if (name === 'kv') {
                db.createObjectStore(name, { keyPath: 'key' });
              } else {
                const store = db.createObjectStore(name, { keyPath: 'id' });
                store.createIndex('date', 'date', { unique: false });
              }
            }
          });
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => {
          usingFallback = true;
          resolve(null);
        };
        req.onblocked = () => {
          usingFallback = true;
          resolve(null);
        };
      } catch (_err) {
        usingFallback = true;
        resolve(null);
      }
    });
    return dbPromise;
  }

  function lsRead(key, fallback) {
    try {
      const raw = root.localStorage.getItem(LS_PREFIX + key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_e) {
      return fallback;
    }
  }

  function lsWrite(key, value) {
    try {
      root.localStorage.setItem(LS_PREFIX + key, JSON.stringify(value));
    } catch (_e) {
      // ignore quota errors
    }
  }

  function txPromise(db, storeName, mode, op) {
    return new Promise((resolve, reject) => {
      try {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = op(store);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      } catch (err) {
        reject(err);
      }
    });
  }

  async function getKV(key, fallback) {
    const db = await openDB();
    if (!db) return lsRead('kv-' + key, fallback);
    try {
      const row = await txPromise(db, 'kv', 'readonly', (s) => s.get(key));
      return row ? row.value : fallback;
    } catch (_e) {
      return lsRead('kv-' + key, fallback);
    }
  }

  async function setKV(key, value) {
    lsWrite('kv-' + key, value);
    const db = await openDB();
    if (!db) return;
    try {
      await txPromise(db, 'kv', 'readwrite', (s) => s.put({ key, value }));
    } catch (_e) {
      // localStorage backup already saved
    }
  }

  async function listStore(storeName) {
    const db = await openDB();
    if (!db) return lsRead(storeName, []);
    try {
      const rows = await txPromise(db, storeName, 'readonly', (s) => s.getAll());
      rows.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      return rows;
    } catch (_e) {
      return lsRead(storeName, []);
    }
  }

  async function putStore(storeName, item) {
    const record = Object.assign({ id: item.id || ('rec_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7)) }, item);
    const db = await openDB();
    if (!db) {
      const arr = lsRead(storeName, []);
      const idx = arr.findIndex((r) => r.id === record.id);
      if (idx >= 0) arr[idx] = record;
      else arr.unshift(record);
      lsWrite(storeName, arr);
      return record;
    }
    try {
      await txPromise(db, storeName, 'readwrite', (s) => s.put(record));
    } catch (_e) {
      const arr = lsRead(storeName, []);
      arr.unshift(record);
      lsWrite(storeName, arr);
    }
    return record;
  }

  async function deleteStore(storeName, id) {
    const db = await openDB();
    if (!db) {
      const arr = lsRead(storeName, []).filter((r) => r.id !== id);
      lsWrite(storeName, arr);
      return;
    }
    try {
      await txPromise(db, storeName, 'readwrite', (s) => s.delete(id));
    } catch (_e) {
      const arr = lsRead(storeName, []).filter((r) => r.id !== id);
      lsWrite(storeName, arr);
    }
  }

  async function clearStore(storeName) {
    lsWrite(storeName, []);
    const db = await openDB();
    if (!db) return;
    try {
      await txPromise(db, storeName, 'readwrite', (s) => s.clear());
    } catch (_e) {
      // ignore
    }
  }

  async function migrateFromV1() {
    const migrated = await getKV('migrated_v1', false);
    if (migrated) return;
    try {
      const legacyCar = root.localStorage.getItem('cb-car');
      if (legacyCar) await setKV('car', JSON.parse(legacyCar));

      const legacyResolved = root.localStorage.getItem('cb-resolved');
      if (legacyResolved) await setKV('resolved', JSON.parse(legacyResolved));

      const legacyChecks = root.localStorage.getItem('cb-checks');
      if (legacyChecks) {
        const parsed = JSON.parse(legacyChecks);
        const converted = {};
        Object.entries(parsed || {}).forEach(([k, v]) => {
          if (typeof v === 'boolean') converted[k] = v ? 'pass' : 'unverified';
          else converted[k] = v;
        });
        await setKV('checks', converted);
      }

      const legacyHist = root.localStorage.getItem('cb-history');
      if (legacyHist) {
        const arr = JSON.parse(legacyHist);
        if (Array.isArray(arr)) {
          for (const h of arr) {
            await putStore('scans', {
              id: 'mig_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
              date: h.date || new Date().toISOString(),
              label: h.label || 'Migrated Scan',
              source: 'simulator',
              score: Number.isFinite(h.score) ? h.score : 0,
              dtcs: Array.isArray(h.dtcs) ? h.dtcs : [],
              metrics: h.metrics || null,
              notes: 'Migrated from Car Buddy v1 localStorage'
            });
          }
        }
      }
      await setKV('migrated_v1', true);
    } catch (_e) {
      // keep app running even if migration fails
    }
  }

  async function exportAll() {
    const [car, checks, resolved, settings, scans, trips] = await Promise.all([
      getKV('car', null),
      getKV('checks', {}),
      getKV('resolved', []),
      getKV('settings', {}),
      listStore('scans'),
      listStore('trips')
    ]);
    return {
      app: 'Car Buddy',
      schemaVersion: 2,
      exportedAt: new Date().toISOString(),
      car,
      checks,
      resolved,
      settings,
      scans,
      trips
    };
  }

  async function importAll(payload) {
    if (!payload || typeof payload !== 'object') throw new Error('Invalid backup JSON');
    if (payload.car && typeof payload.car === 'object') await setKV('car', payload.car);
    if (payload.checks && typeof payload.checks === 'object') await setKV('checks', payload.checks);
    if (Array.isArray(payload.resolved)) await setKV('resolved', payload.resolved);
    if (payload.settings && typeof payload.settings === 'object') await setKV('settings', payload.settings);
    if (Array.isArray(payload.scans)) {
      for (const s of payload.scans) {
        if (s && s.date) await putStore('scans', s);
      }
    }
    if (Array.isArray(payload.trips)) {
      for (const t of payload.trips) {
        if (t && t.date) await putStore('trips', t);
      }
    }
  }

  async function clearAll() {
    await clearStore('scans');
    await clearStore('trips');
    await setKV('checks', {});
    await setKV('resolved', []);
    await setKV('car', {
      make: 'Your vehicle',
      model: 'Not configured',
      year: '',
      vin: '',
      fuel: 'Petrol',
      odo: '',
      reg: '',
      notes: ''
    });
  }

  root.CB = root.CB || {};
  root.CB.db = {
    openDB,
    migrateFromV1,
    getKV,
    setKV,
    listScans: () => listStore('scans'),
    addScan: (scan) => putStore('scans', scan),
    deleteScan: (id) => deleteStore('scans', id),
    listTrips: () => listStore('trips'),
    addTrip: (trip) => putStore('trips', trip),
    deleteTrip: (id) => deleteStore('trips', id),
    exportAll,
    importAll,
    clearAll,
    getStorageMode: () => (usingFallback ? 'localStorage fallback' : 'IndexedDB')
  };
})(window);
