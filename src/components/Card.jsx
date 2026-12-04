import { Link } from "react-router-dom";

export default function Card({ item }) {
  // Вся карточка ведёт на страницу товара. Название, изображение и цену получаем через свойство item.
  return (
    <Link to={`/items/${item.id}`} className="card">
      {item.thumbnail && <img src={item.thumbnail} alt={item.title} />}
      <h3>{item.title}</h3>
      <p>{item.category}</p>
      <b>${item.price}</b>
    </Link>
  );
}
