import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { createItem, updateItem, deleteItem } from "../services/service.js";
import { fetchCatalog } from "./catalogSlice.js";
import { fetchItemDetails } from "./itemDetailsSlice.js";

import { changeKey, isLocalItem, loadItemChanges, saveItemChanges } from "../services/itemChanges.js";

export const selectItemMutation = (state) => state.itemMutation;

export const selectItemChanges = (state) => selectItemMutation(state).changes;
export const selectItemChange = (state, id) => selectItemChanges(state)[changeKey(id)];

export const mutateItem = createAsyncThunk(
  "itemMutation/submit",
  async ({ type, id, data }, { dispatch, getState }) => {
    let result;
    const local = isLocalItem(id);
    const currentChanges = selectItemChanges(getState());
    switch (type) {
      case "create":
        await createItem(data);
        result = { ...data, id: `local-${crypto.randomUUID()}`, rating: 0 };
        break;
      case "update":
        if (!local) await updateItem(id, data);
        result = { ...currentChanges[changeKey(id)], ...data, id };
        break;
      case "delete":
        if (!local) await deleteItem(id);
        result = { id, isDeleted: true };
        break;
      default:
        throw new Error("Неизвестная операция");
    }

    saveItemChanges({ ...currentChanges, [changeKey(result.id)]: result });

    if (!local) {
      const refreshes = [dispatch(fetchCatalog({ force: true }))];
      if (type === "update") {
        refreshes.push(dispatch(fetchItemDetails({ id, force: true })));
      }
      await Promise.all(refreshes);
    }
    return result;
  },
  {
    condition: (_, { getState }) => selectItemMutation(getState()).status !== "pending",
  }
);

const itemMutationSlice = createSlice({
  name: "itemMutation",
  initialState: () => ({
    status: "idle",
    error: null,
    requestId: null,
    changes: loadItemChanges(),
  }),
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(mutateItem.pending, (state, action) => {
        state.status = "pending";
        state.error = null;
        state.requestId = action.meta.requestId;
      })
      .addCase(mutateItem.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.changes[changeKey(action.payload.id)] = action.payload;
        state.status = "succeeded";
        state.requestId = null;
      })
      .addCase(mutateItem.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.status = "failed";
        state.error = action.error;
        state.requestId = null;
      });
  },
});

export default itemMutationSlice.reducer;
