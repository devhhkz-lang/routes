const STORAGE_KEY = "catalog-demo-changes-v1";

export const changeKey = (id) => `item:${id}`;
export const isLocalItem = (id) => String(id).startsWith("local-");

export function loadItemChanges() {
  try {
    return JSON.parse(globalThis.localStorage?.getItem(STORAGE_KEY) ?? "{}") ?? {};
  } catch {
    return {};
  }
}

export function saveItemChanges(changes) {
  globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(changes));
}
