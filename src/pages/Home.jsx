import { Link } from "react-router-dom";

function moveScene(event) {
  if (event.pointerType !== "mouse") return;
  const scene = event.currentTarget;
  const bounds = scene.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width - 0.5;
  const y = (event.clientY - bounds.top) / bounds.height - 0.5;
  scene.style.setProperty("--scene-x", `${x * -22}px`);
  scene.style.setProperty("--scene-y", `${y * -14}px`);
}

function resetScene(event) {
  event.currentTarget.style.removeProperty("--scene-x");
  event.currentTarget.style.removeProperty("--scene-y");
}

export default function Home() {
  return (
    <div className="home">
      <section className="hero" onPointerMove={moveScene} onPointerLeave={resetScene}>
        <div className="hero-art" aria-hidden="true" />
        <div className="hero-inner">
          <p className="eyebrow">Каталог и аналитика</p>
          <h1>AFTER<span>GLOW</span></h1>
          <p className="hero-description">
            Найди нужное в каталоге. Сравни цены, рейтинги и наличие в одном месте.
          </p>
          <div className="hero-actions">
            <Link className="action primary" to="/items">Открыть каталог <span aria-hidden="true">↗</span></Link>
            <Link className="action" to="/dashboard">Статистика</Link>
          </div>
        </div>
      </section>
      <section className="home-categories" aria-labelledby="categories-title">
        <h2 id="categories-title">Каталог по категориям</h2>
        <div className="category-grid">
          <Link to="/items?category=smartphones"><span>Смартфоны</span><span aria-hidden="true">↗</span></Link>
          <Link to="/items?category=fragrances"><span>Парфюмерия</span><span aria-hidden="true">↗</span></Link>
          <Link to="/items?category=furniture"><span>Мебель</span><span aria-hidden="true">↗</span></Link>
        </div>
      </section>
    </div>
  );
}
