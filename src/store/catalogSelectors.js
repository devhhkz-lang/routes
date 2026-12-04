import { createSelector } from "@reduxjs/toolkit";
import { changeKey, isLocalItem } from "../services/itemChanges.js";
import { selectCatalog } from "./catalogSlice.js";
import { selectItemChanges } from "./itemMutationSlice.js";

export const selectCatalogItems = createSelector(
  [(state) => selectCatalog(state).data, selectItemChanges],
  (items, changes) => {
    const merged = (items ?? []).flatMap((item) => {
      const change = changes[changeKey(item.id)];
      if (change?.isDeleted) return [];
      return [change ? { ...item, ...change, id: item.id } : item];
    });
    const added = Object.values(changes).filter((item) => isLocalItem(item.id) && !item.isDeleted);
    return [...added, ...merged];
  }
);

function countBy(items, key) {
  const counts = new Map();
  items.forEach((item) => counts.set(item[key], (counts.get(item[key]) ?? 0) + 1));
  return Object.fromEntries(counts);
}

export const selectDashboardStats = createSelector(
  [selectCatalogItems, (_, minRating) => minRating],
  (all, minRating) => {
    const items = all.filter((item) => item.rating >= minRating);
    const total = items.length;
    const sum = (key) => items.reduce((value, item) => value + item[key], 0);
    const average = (key) => total ? (sum(key) / total).toFixed(2) : 0;
    const best = items.reduce((top, item) => !top || item.rating > top.rating ? item : top, undefined);
    return {
      total,
      averagePrice: average("price"),
      averageRating: average("rating"),
      stock: sum("stock"),
      byCategory: countBy(items, "category"),
      byAvailability: countBy(items, "availabilityStatus"),
      best,
    };
  }
);
