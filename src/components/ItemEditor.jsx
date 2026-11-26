import { useState } from "react";
import { useItemMutation } from "../hooks/useItems";

export default function ItemEditor({ item, onDone, onCancel }) {
  const { mutateAsync, isPending } = useItemMutation();
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setError("");
    const values = new FormData(event.currentTarget);
    const data = {
      title: values.get("title").trim(),
      description: values.get("description").trim(),
      category: values.get("category").trim(),
      price: Number(values.get("price")),
      stock: Number(values.get("stock")),
    };
    if (!data.title || !data.category) {
      setError("Укажите название и категорию.");
      return;
    }
    data.availabilityStatus = data.stock === 0 ? "Out of Stock" : data.stock < 10 ? "Low Stock" : "In Stock";
    try {
      const result = await mutateAsync({ type: item ? "update" : "create", id: item?.id, data });
      onDone(result);
    } catch (failure) {
      setError(failure.message);
    }
  }

  return (
    <form className="item-editor" onSubmit={submit}>
      <label>Название<input name="title" defaultValue={item?.title} required /></label>
      <label>Описание<textarea name="description" defaultValue={item?.description} /></label>
      <label>Категория<input name="category" defaultValue={item?.category} required /></label>
      <label>Цена<input name="price" type="number" min="0" step="0.01" defaultValue={item?.price} required /></label>
      <label>Количество<input name="stock" type="number" min="0" step="1" defaultValue={item?.stock} required /></label>
      {error && <p className="msg error" role="alert">{error}</p>}
      <div className="links">
        <button type="submit" disabled={isPending}>{isPending ? "Сохраняем…" : "Сохранить"}</button>
        <button type="button" disabled={isPending} onClick={onCancel}>Отмена</button>
      </div>
    </form>
  );
}
