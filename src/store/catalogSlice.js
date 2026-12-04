import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { getItems } from "../services/service.js";

// Дашборд переиспользует полный список из памяти Redux до пяти минут. После перезагрузки страницы память сбрасывается.
const STALE_TIME = 5 * 60 * 1000;

export const selectCatalog = (state) => state.catalog;

export const fetchCatalog = createAsyncThunk(
  "catalog/fetch",
  async (_, { signal }) => {
    let result;
    try {
      result = await getItems(signal);
    } catch (error) {
      if (signal.aborted) throw error;
      result = await getItems(signal);
    }
    return { ...result, loadedAt: Date.now() };
  },
  {
    condition: (options, { getState }) => {
      const { status, loadedAt, fromCache } = selectCatalog(getState());
      // Принудительное обновление обходит проверку свежести; при восстановлении сети обновляем ответ из офлайн-кеша.
      if (options?.force) return true;
      return status !== "pending" &&
        (Date.now() - loadedAt >= STALE_TIME || (options?.reconnect === true && fromCache));
    },
  }
);

const catalogSlice = createSlice({
  name: "catalog",
  initialState: {
    data: undefined,
    fromCache: false,
    status: "idle",
    error: "",
    loadedAt: 0,
    requestId: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchCatalog.pending, (state, action) => {
        state.status = "pending";
        state.error = "";
        state.requestId = action.meta.requestId;
      })
      .addCase(fetchCatalog.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.data = action.payload.data;
        state.fromCache = action.payload.fromCache;
        state.status = "succeeded";
        state.loadedAt = action.payload.loadedAt;
        state.requestId = null;
      })
      .addCase(fetchCatalog.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.status = "failed";
        state.error = action.error.message || "Ошибка загрузки данных";
        state.loadedAt = 0;
        state.requestId = null;
      });
  },
});

export default catalogSlice.reducer;
