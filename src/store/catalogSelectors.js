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

const sortItems = {
  "price-asc": (a, b) => a.price - b.price,
  "price-desc": (a, b) => b.price - a.price,
  "rating-desc": (a, b) => b.rating - a.rating,
};
const PER_PAGE = 12;

export const selectCatalogPage = createSelector(
  [selectCatalogItems, (_, search) => search],
  (all, search) => {
    const params = new URLSearchParams(search);
    const query = (params.get("q") ?? "").toLowerCase();
    const category = params.get("category");
    const stock = params.get("stock");
    const sort = params.get("sort") ?? "";
    const requestedPage = Number(params.get("page"));
    const items = all.filter((item) =>
      item.title.toLowerCase().includes(query) &&
      (!category || item.category === category) &&
      (!stock || item.availabilityStatus === stock)
    );
    if (Object.hasOwn(sortItems, sort)) items.sort(sortItems[sort]);
    const pages = Math.ceil(items.length / PER_PAGE);
    const page = Number.isInteger(requestedPage)
      ? Math.max(1, Math.min(requestedPage, pages || 1))
      : 1;
    return {
      total: items.length,
      visible: items.slice((page - 1) * PER_PAGE, page * PER_PAGE),
      page,
      pages,
      categories: [...new Set(all.map((item) => item.category))],
      stockOptions: [...new Set(all.map((item) => item.availabilityStatus))],
    };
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
