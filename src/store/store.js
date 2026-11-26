import { configureStore } from "@reduxjs/toolkit";
import catalogReducer from "./catalogSlice.js";
import itemDetailsReducer from "./itemDetailsSlice.js";
import itemMutationReducer from "./itemMutationSlice.js";

export const store = configureStore({
  reducer: {
    catalog: catalogReducer,
    itemDetails: itemDetailsReducer,
    itemMutation: itemMutationReducer,
  },
});
