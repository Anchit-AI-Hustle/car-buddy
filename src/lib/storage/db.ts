import { openDB, IDBPDatabase } from "idb";
import {
  MechanicalCheckItem,
  ScanSnapshot,
  VehicleProfile,
} from "../obd/types";
import { DEFAULT_MECHANICAL_CHECKS } from "../obd/diagnosticEngine";

const DB_NAME = "car_buddy_db";
const DB_VERSION = 1;

export const DEFAULT_VEHICLE_PROFILE: VehicleProfile = {
  id: "primary-vehicle",
  nickname: "Primary Daily Driver",
  vin: "MA3EJKD1S00482915",
  make: "Maruti Suzuki India",
  model: "Baleno / Swift (OBD-II)",
  year: "2025",
  fuelType: "Petrol",
  odometerKm: 42450,
  registration: "UP-16-CB-2026",
};

interface CarBuddySchema {
  profile: {
    key: string;
    value: VehicleProfile;
  };
  scans: {
    key: string;
    value: ScanSnapshot;
  };
  mechanical: {
    key: string;
    value: MechanicalCheckItem;
  };
  meta: {
    key: string;
    value: { key: string; resolvedRepairs: string[] };
  };
}

let dbPromise: Promise<IDBPDatabase<CarBuddySchema>> | null = null;

function getDb(): Promise<IDBPDatabase<CarBuddySchema>> | null {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return null;
  }
  if (!dbPromise) {
    dbPromise = openDB<CarBuddySchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("profile")) {
          db.createObjectStore("profile", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("scans")) {
          db.createObjectStore("scans", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("mechanical")) {
          db.createObjectStore("mechanical", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("meta")) {
          db.createObjectStore("meta", { keyPath: "key" });
        }
      },
    });
  }
  return dbPromise;
}

export async function loadVehicleProfile(): Promise<VehicleProfile> {
  const db = await getDb();
  if (!db) return DEFAULT_VEHICLE_PROFILE;
  const saved = await db.get("profile", "primary-vehicle");
  return saved ?? DEFAULT_VEHICLE_PROFILE;
}

export async function saveVehicleProfile(profile: VehicleProfile): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.put("profile", profile);
}

export async function loadMechanicalChecks(): Promise<MechanicalCheckItem[]> {
  const db = await getDb();
  if (!db) return DEFAULT_MECHANICAL_CHECKS;
  const all = await db.getAll("mechanical");
  if (all.length === 0) {
    const tx = db.transaction("mechanical", "readwrite");
    for (const item of DEFAULT_MECHANICAL_CHECKS) {
      await tx.store.put(item);
    }
    await tx.done;
    return DEFAULT_MECHANICAL_CHECKS;
  }
  // Preserve default ordering
  const map = new Map(all.map((i) => [i.id, i]));
  return DEFAULT_MECHANICAL_CHECKS.map((def) => map.get(def.id) ?? def);
}

export async function saveMechanicalCheck(item: MechanicalCheckItem): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.put("mechanical", item);
}

export async function loadScanSnapshots(): Promise<ScanSnapshot[]> {
  const db = await getDb();
  if (!db) return [];
  const all = await db.getAll("scans");
  return all.sort((a, b) => b.timestamp - a.timestamp);
}

export async function saveScanSnapshot(snapshot: ScanSnapshot): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.put("scans", snapshot);
}

export async function deleteScanSnapshot(id: string): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.delete("scans", id);
}

export async function loadResolvedRepairs(): Promise<string[]> {
  const db = await getDb();
  if (!db) return [];
  const record = await db.get("meta", "resolved");
  return record?.resolvedRepairs ?? [];
}

export async function saveResolvedRepairs(ids: string[]): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.put("meta", { key: "resolved", resolvedRepairs: ids });
}
