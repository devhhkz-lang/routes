import { useSelector } from "react-redux";
import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useItems } from "../hooks/useItems";
import { useOnline } from "../hooks/useOnline";
import Status from "../components/Status";
import CachedBanner from "../components/CachedBanner";
import CategoryMap from "../components/CategoryMap";

import { selectDashboardStats } from "../store/catalogSelectors";

// Блок разбивки: каждая строка — ссылка на каталог с фильтром
function Breakdown({ title, counts, param }) {
  return (
    <section className="breakdown">
      <h3>{title}</h3>
      {Object.entries(counts).map(([name, n]) => (
        <p key={name}>
          <Link to={`/items?${param}=${encodeURIComponent(name)}`}>{name}</Link>: {n}
        </p>
      ))}
    </section>
  );
}

export default function Dashboard() {
  const [minRating, setMinRating] = useState(0); // интерактивный фильтр
  const { data, error, loading, fromCache, refetch } = useItems();
  const online = useOnline();
  const location = useLocation();

  const stats = useSelector((state) => selectDashboardStats(state, minRating));

  // Нет сети, данных нет вообще (ни свежих, ни из кэша): страница /offline
  if (error && !data && !online) {
    return <Navigate to="/offline" replace state={{ from: location.pathname }} />;
  }

  return (
    <>
      <h1>Статистика</h1>
      <CachedBanner show={fromCache} />

      <select
        aria-label="Минимальный рейтинг"
        className="dash-filter"
        value={minRating}
        onChange={(e) => setMinRating(Number(e.target.value))}
      >
        <option value={0}>Любой рейтинг</option>
        <option value={3}>Рейтинг 3+</option>
        <option value={4}>Рейтинг 4+</option>
        <option value={4.5}>Рейтинг 4.5+</option>
      </select>

      <Status loading={loading} error={error} />
      {error && <button onClick={refetch}>Повторить загрузку</button>}

      {(data || stats.total > 0) && (
        <>
          <div className="stats">
            <div>Товаров: <b>{stats.total}</b></div>
            <div>Средняя цена: <b>${stats.averagePrice}</b></div>
            <div>Средний рейтинг: <b>{stats.averageRating}</b></div>
            <div>Всего на складе: <b>{stats.stock}</b></div>
          </div>

          <div className="breakdowns">
            <CategoryMap counts={stats.byCategory} />
            <Breakdown title="По наличию" counts={stats.byAvailability} param="stock" />
          </div>

          {stats.best && (
            <p>Лучший товар: <Link to={`/items/${stats.best.id}`}>{stats.best.title}</Link> ({stats.best.rating})</p>
          )}
          <Link to="/items">Все товары</Link>
        </>
      )}
    </>
  );
}
