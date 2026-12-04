import { useEffect, useState } from "react";

import { Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useCatalogPage, useDebounce } from "../hooks/useCatalogPage";
import { useOnline } from "../hooks/useOnline";
import Card from "../components/Card";
import Status from "../components/Status";
import CachedBanner from "../components/CachedBanner";

import ItemEditor from "../components/ItemEditor";


function Select({ value, onChange, options, label }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{label}</option>
      {options.map((o) => <option key={o}>{o}</option>)}
    </select>
  );
}

export default function Items() {
  const [params, setParams] = useSearchParams();

  const online = useOnline();
  const location = useLocation();
  const navigate = useNavigate();
  // Передаём параметры URL в хук. Он возвращает данные страницы и признак ответа из кеша.
  const { data, error, loading, fromCache, refetch } = useCatalogPage(location.search);
  const [adding, setAdding] = useState(false);

  // Значения берём из URL
  const q = params.get("q") || "";
  const [draft, setDraft] = useState({ source: q, value: q });
  if (draft.source !== q) setDraft({ source: q, value: q });
  const search = draft.source === q ? draft.value : q;
  const category = params.get("category") || "";
  const stock = params.get("stock") || "";
  const sort = params.get("sort") || "";
  const { total, visible = [], page, pages, categories = [], brands = [], stockOptions = [] } = data || {};
  const settled = useDebounce(draft);
  useEffect(() => {
    if (settled.source !== q || settled.value === q) return;
    const next = new URLSearchParams(params);
    if (settled.value) next.set("q", settled.value);
    else next.delete("q");
    next.delete("page");
    setParams(next);
  }, [settled, q, params, setParams]);

  // Нет сети и данных нет вообще (ни свежих, ни из кэша): страница /offline
  if (error && !data && !online) {
    return (
      <Navigate
        to="/offline"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }

  // Меняем один параметр в URL (при смене фильтра возвращаемся на 1 страницу)
  function update(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    setParams(next);
  }

  return (
    <div className={location.state?.fromHero ? "catalog-arrival" : undefined}>
      <div className="catalog-heading">
        <h1>Товары</h1>
        <button type="button" onClick={() => setAdding(true)} disabled={!online || adding}>Добавить товар</button>
      </div>
      {adding && (
        <ItemEditor
          onCancel={() => setAdding(false)}
          onDone={(item) => navigate(`/items/${item.id}`)}
        />
      )}
      {/* Если Service Worker вернул копию, баннер предупредит, что цены и остатки могли измениться. */}
      <CachedBanner show={fromCache} />

      <div className="filters">
        <input placeholder="Поиск..." value={search} onChange={(e) => setDraft({ source: q, value: e.target.value })} />
        <Select label="Все категории" value={category} onChange={(v) => update("category", v)}
          options={categories} />
        <Select label="Любое наличие" value={stock} onChange={(v) => update("stock", v)}
          options={stockOptions} />
        <Select label="Все бренды" value={params.get("brand") || ""} onChange={v => update("brand", v)} options={brands} />
        <label>Цена до<input type="number" min="0" value={params.get("maxPrice") || ""} onChange={e => update("maxPrice", e.target.value)} /></label>
        <Select label="Минимальный рейтинг" value={params.get("minRating") || ""} onChange={v => update("minRating", v)} options={[1,2,3,4,5]} />
        <label>Товаров на странице<select value={params.get("size") || "12"} onChange={e => update("size", e.target.value)}>{[12,24,48].map(n => <option key={n}>{n}</option>)}</select></label>
        <select aria-label="Сортировка" value={sort} onChange={(e) => update("sort", e.target.value)}>
          <option value="">Без сортировки</option>
          <option value="price-asc">Цена ↑</option>
          <option value="price-desc">Цена ↓</option>
          <option value="rating-desc">Рейтинг ↓</option>
        </select>
      </div>

      <Status loading={loading} error={error} />
      {error && <button onClick={refetch}>Повторить загрузку</button>}
      {!loading && !error && total === 0 && <p className="msg">Ничего не найдено</p>}

      <div className="grid">
        {/* Один элемент visible даёт одну карточку. По ключу id React узнаёт товар после фильтрации. */}
        {visible.map((item) => <Card key={item.id} item={item} />)}
      </div>

      {pages > 1 && (
        <div className="pagination">
          <button disabled={page <= 1} onClick={() => update("page", page - 1)}>Назад</button>
          <span>{page} / {pages}</span>
          <button disabled={page >= pages} onClick={() => update("page", page + 1)}>Вперёд</button>
        </div>
      )}
    </div>
  );
}
