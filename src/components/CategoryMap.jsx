import { Link } from "react-router-dom";

const colors = ["#ff96bc", "#ffc182", "#82e1cf", "#bda9ff"];

export default function CategoryMap({ counts }) {
  const categories = Object.entries(counts).sort(
    ([a, aCount], [b, bCount]) => bCount - aCount || a.localeCompare(b)
  );
  const largest = categories[0]?.[1] ?? 1;

  return (
    <section className="breakdown category-map" aria-labelledby="category-map-title">
      <h3 id="category-map-title">Карта категорий</h3>
      {categories.length === 0 ? <p>Нет товаров с таким рейтингом.</p> : (
        <ul className="category-map-list">
          {categories.map(([category, count], index) => (
            <li key={category}>
              <Link
                to={`/items?${new URLSearchParams({ category })}`}
                style={{ "--bar-fill": `${count / largest * 100}%`, "--bar-color": colors[index % colors.length] }}
              >
                <span>{category.replaceAll("-", " ")}</span>
                <strong>{count}</strong>
                <span className="category-bar" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
