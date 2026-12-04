import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { useItem, useItemMutation } from "../hooks/useItems";
import { useOnline } from "../hooks/useOnline";
import Status from "../components/Status";
import CachedBanner from "../components/CachedBanner";

import ItemEditor from "../components/ItemEditor";
import { isLocalItem } from "../services/itemChanges";

export default function ItemDetails() {
  const { id } = useParams();
  return <ItemDetailsContent key={id} id={id} />;
}

function ItemDetailsContent({ id }) {
  const navigate = useNavigate();
  const location = useLocation();
  const online = useOnline();
  const { data: item, error, loading, fromCache, refetch, deleted } = useItem(id);

  const { mutateAsync, isPending } = useItemMutation();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [mutationError, setMutationError] = useState("");
  const canChange = online || isLocalItem(id);

  async function remove() {
    setMutationError("");
    try {
      await mutateAsync({ type: "delete", id });
      navigate("/items", { replace: true });
    } catch (failure) {
      setMutationError(failure.message);
    }
  }

  // Нет сети, а этот товар раньше не открывали (в кэше его нет): страница /offline
  if (error && !item && !online && !isLocalItem(id)) {
    return <Navigate to="/offline" replace state={{ from: location.pathname }} />;
  }

  return (
    <>
      <p className="links">
        <button onClick={() => navigate(-1)}>← Назад</button>
        <Link to="/items">Все товары</Link>
      </p>

      <CachedBanner show={fromCache} />

      <Status loading={loading} error={error} />
      {error && refetch && <button onClick={refetch}>Повторить загрузку</button>}

      {deleted && <p className="msg">Товар удалён.</p>}
      {item && (
        <div className="details">
          {item.thumbnail && <img src={item.thumbnail} alt={item.title} />}
          <div>
            <h1>{item.title}</h1>
            <p>{item.description}</p>
            <ul>
              <li>Категория: {item.category}</li>
              <li>Бренд: {item.brand || "—"}</li>
              <li>Цена: ${item.price}</li>
              {item.discountPercentage != null && <li>Скидка: {item.discountPercentage}%</li>}
              <li>Рейтинг: {item.rating}</li>
              <li>На складе: {item.stock} ({item.availabilityStatus})</li>
              {item.warrantyInformation != null && <li>Гарантия: {item.warrantyInformation}</li>}
              {item.shippingInformation != null && <li>Доставка: {item.shippingInformation}</li>}
            </ul>
            <div className="links">
              <button className="primary" onClick={() => navigate("/orders?" + new URLSearchParams({
                product: String(item.id), add: crypto.randomUUID()
              }))}>В корзину</button>
              <button disabled={!canChange || isPending || editing || confirming} onClick={() => setEditing(true)}>
                Редактировать
              </button>
              <button disabled={!canChange || isPending || editing || confirming} onClick={() => setConfirming(true)}>
                Удалить
              </button>
            </div>
            {editing && (
              <ItemEditor item={item} onCancel={() => setEditing(false)} onDone={() => setEditing(false)} />
            )}
            {confirming && (
              <div className="links">
                <p>Удалить этот товар?</p>
                <button disabled={isPending} onClick={remove}>Подтвердить</button>
                <button disabled={isPending} onClick={() => { setConfirming(false); setMutationError(""); }}>Отмена</button>
              </div>
            )}
            {mutationError && <p className="msg error" role="alert">{mutationError}</p>}
          </div>
        </div>
      )}
    </>
  );
}
