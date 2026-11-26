import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { getItem } from "../services/service.js";

const STALE_TIME = 5 * 60 * 1000;
const itemKey = (id) => `item:${id}`;

export const selectItemDetails = (state, id) =>
  state.itemDetails.byId[itemKey(id)];

export const fetchItemDetails = createAsyncThunk(
  "itemDetails/fetch",
  async ({ id }, { signal }) => {
    let result;
    try {
      result = await getItem(id, signal);
    } catch (error) {
      if (signal.aborted) throw error;
      result = await getItem(id, signal);
    }
    return { ...result, loadedAt: Date.now() };
  },
  {
    condition: ({ id, force, reconnect }, { getState }) => {
      if (id == null || id === "") return false;
      const entry = selectItemDetails(getState(), id);
      if (force || !entry) return true;
      return entry.status !== "pending" &&
        (Date.now() - entry.loadedAt >= STALE_TIME || (reconnect === true && entry.fromCache));
    },
  }
);

const itemDetailsSlice = createSlice({
  name: "itemDetails",
  initialState: { byId: {} },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchItemDetails.pending, (state, action) => {
        const key = itemKey(action.meta.arg.id);
        state.byId[key] = {
          ...state.byId[key],
          status: "pending",
          error: "",
          requestId: action.meta.requestId,
        };
      })
      .addCase(fetchItemDetails.fulfilled, (state, action) => {
        const key = itemKey(action.meta.arg.id);
        if (state.byId[key]?.requestId !== action.meta.requestId) return;
        state.byId[key] = {
          ...action.payload,
          status: "succeeded",
          error: "",
        };
      })
      .addCase(fetchItemDetails.rejected, (state, action) => {
        const entry = state.byId[itemKey(action.meta.arg.id)];
        if (entry?.requestId !== action.meta.requestId) return;
        entry.status = "failed";
        entry.error = action.error.message || "Ошибка загрузки товара";
        entry.loadedAt = 0;
        delete entry.requestId;
      });
  },
});

export default itemDetailsSlice.reducer;
