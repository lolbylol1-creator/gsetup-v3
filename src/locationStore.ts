import { useSyncExternalStore } from "react";
import { LOCATIONS, type Location } from "./data/locations";

const LOCATION_KEY = "gsetup-location";
const DEFAULT_LOCATION = LOCATIONS.find((item) => item.city === "Санкт-Петербург" && item.region === "Санкт-Петербург")!;
const listeners = new Set<() => void>();

function resolveLocation(value: unknown): Location | undefined {
  if (typeof value === "string") return LOCATIONS.find((item) => item.city === value);
  if (!value || typeof value !== "object") return undefined;
  const candidate = value as Partial<Location>;
  return LOCATIONS.find((item) => item.city === candidate.city && item.region === candidate.region);
}

function decodeLocation(raw: string | null): Location {
  if (!raw) return DEFAULT_LOCATION;
  try {
    return resolveLocation(JSON.parse(raw)) || DEFAULT_LOCATION;
  } catch {
    // Older versions stored only the city, without JSON or a region.
    return resolveLocation(raw) || DEFAULT_LOCATION;
  }
}

let selectedLocation: Location = (() => {
  try { return decodeLocation(localStorage.getItem(LOCATION_KEY)); }
  catch { return DEFAULT_LOCATION; }
})();

const emit = () => listeners.forEach((listener) => listener());

function handleStorage(event: StorageEvent) {
  if (event.key !== LOCATION_KEY && event.key !== null) return;
  const next = decodeLocation(event.key === null ? null : event.newValue);
  if (next === selectedLocation) return;
  selectedLocation = next;
  emit();
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", handleStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", handleStorage);
  };
}

export const getSelectedLocation = () => selectedLocation;
export const useSelectedLocation = () => useSyncExternalStore(subscribe, getSelectedLocation, () => DEFAULT_LOCATION);

export function selectLocation(location: Location) {
  const next = resolveLocation(location);
  if (!next) return;
  try { localStorage.setItem(LOCATION_KEY, JSON.stringify(next)); }
  catch { /* Keep selection usable in memory when browser storage is unavailable. */ }
  if (next !== selectedLocation) {
    selectedLocation = next;
    emit();
  }
}

export const formatLocation = (location: Location) => location.city === location.region ? location.city : `${location.city}, ${location.region}`;