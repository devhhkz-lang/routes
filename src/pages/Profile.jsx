import { Link } from "react-router-dom";
import { useOrders } from "../hooks/useOrders";
import { useAuth } from "../hooks/useAuth";
import useAuthAction from "../hooks/useAuthAction";
export default function Profile() {
  const { user, logout } = useAuth();
  const history = useOrders(user.uid);
  const { pending, error, execute } = useAuthAction();
  return <section className="profile">
    <h1>Профиль</h1>
    <dl><dt>Email</dt><dd>{user.email || "Email не указан"}</dd><dt>UID</dt><dd>{user.uid}</dd></dl>
    <h2>Мои заказы</h2>
    {history.loading && <p>Загрузка…</p>}
    {history.error && <p role="alert">{history.error}</p>}
    {history.orders?.length === 0 && <p>Заказов пока нет.</p>}
    <ul>{history.orders?.map(order => <li key={order.id}>{order.name} · {order.quantity} шт. · ${(order.totalCents / 100).toFixed(2)}</li>)}</ul>
    <Link to="/orders">Открыть корзину</Link>
    {error && <p role="alert" className="error">{error}</p>}
    <button disabled={pending} onClick={() => execute(logout)}>{pending ? "Выходим..." : "Выйти"}</button>
  </section>;
}
