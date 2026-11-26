import { useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchCatalog, selectCatalog } from "../store/catalogSlice";
import { fetchItemDetails, selectItemDetails } from "../store/itemDetailsSlice";
import { mutateItem, selectItemChange, selectItemMutation } from "../store/itemMutationSlice";

import { isLocalItem } from "../services/itemChanges";

export function useItems() {
  const dispatch = useDispatch();
  const { data, fromCache, status, error } = useSelector(selectCatalog);

  useEffect(() => {
    const refreshOnReconnect = () => dispatch(fetchCatalog({ reconnect: true }));
    const refreshOnFocus = () => {
      if (document.visibilityState === "visible") dispatch(fetchCatalog());
    };

    dispatch(fetchCatalog());
    window.addEventListener("online", refreshOnReconnect);
    document.addEventListener("visibilitychange", refreshOnFocus);
    return () => {
      window.removeEventListener("online", refreshOnReconnect);
      document.removeEventListener("visibilitychange", refreshOnFocus);
    };
  }, [dispatch]);

  return {
    data,
    fromCache,
    error,
    loading: !data && (status === "idle" || status === "pending"),
    refreshing: status === "pending",
    refetch: () => dispatch(fetchCatalog({ force: true })),
  };
}

export function useItem(id) {
  const dispatch = useDispatch();
  const entry = useSelector((state) => selectItemDetails(state, id));
  const change = useSelector((state) => selectItemChange(state, id));
  const local = isLocalItem(id);
  const deleted = Boolean(change?.isDeleted);
  const { data: original, fromCache = false, status = "idle", error = "" } = entry ?? {};
  const data = useMemo(() => {
    if (deleted) return undefined;
    if (local) return change;
    return original && change ? { ...original, ...change, id: original.id } : original;
  }, [change, deleted, local, original]);

  useEffect(() => {
    if (local || deleted) return;
    const refreshOnReconnect = () => dispatch(fetchItemDetails({ id, reconnect: true }));
    const refreshOnFocus = () => {
      if (document.visibilityState === "visible") dispatch(fetchItemDetails({ id }));
    };

    dispatch(fetchItemDetails({ id }));
    window.addEventListener("online", refreshOnReconnect);
    document.addEventListener("visibilitychange", refreshOnFocus);
    return () => {
      window.removeEventListener("online", refreshOnReconnect);
      document.removeEventListener("visibilitychange", refreshOnFocus);
    };
  }, [deleted, dispatch, id, local]);

  return {
    data,
    fromCache,
    error: local && !data && !deleted ? "Товар не найден" : (deleted ? "" : error),
    deleted,
    loading: !local && !deleted && !data && (status === "idle" || status === "pending"),
    refreshing: status === "pending",
    refetch: local || deleted ? undefined : () => dispatch(fetchItemDetails({ id, force: true })),
  };
}

export function useItemMutation() {
  const dispatch = useDispatch();
  const { status, error } = useSelector(selectItemMutation);

  return {
    error,
    isPending: status === "pending",
    isSuccess: status === "succeeded",
    isError: status === "failed",
    mutate: (operation) => { void dispatch(mutateItem(operation)); },
    mutateAsync: (operation) => dispatch(mutateItem(operation)).unwrap(),
  };
}
