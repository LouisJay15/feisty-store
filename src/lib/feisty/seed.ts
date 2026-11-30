import { parseSettings, type StoreSettings } from "@/lib/domain/settings";
import type { LocalData } from "@/server/backend/local/db";
import { feistyCatalog } from "./catalog";
import { FEISTY_SETTINGS } from "./settings";

export { feistyCatalog };

export function feistySettings(): StoreSettings {
  return parseSettings(FEISTY_SETTINGS);
}

/**
 * Store names that mean "nobody has branded this store yet": Halden's demo
 * store and the blank default. Only those are replaced without being asked.
 */
const UNBRANDED = new Set(["", "Halden", "My Store"]);

export function isUnbranded(settings: StoreSettings | null): boolean {
  return !settings || UNBRANDED.has(settings.store.name.trim());
}

/**
 * Feisty™'s settings in place of the current ones, keeping the shop address
 * the owner set after deploying (Settings → Store) and their logo.
 */
export function brandedSettings(current: StoreSettings | null): StoreSettings {
  const feisty = feistySettings();
  if (!current) return feisty;
  return parseSettings({
    ...feisty,
    store: {
      ...feisty.store,
      siteUrl: current.store.siteUrl,
      logoUrl: current.store.logoUrl || feisty.store.logoUrl,
    },
  });
}

/** A brand-new local store (no Supabase yet): the Feisty™ shop, with no orders and no owner. */
export function feistyLocalData(): LocalData {
  return {
    version: 1,
    settings: feistySettings(),
    ...feistyCatalog(),
    orders: [],
    nextOrderNumber: 1001,
    owner: null,
  };
}
