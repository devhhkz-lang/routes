import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useOrders } from '../hooks/useOrders';
import { useAuth } from '../hooks/useAuth';
import { useItem } from '../hooks/useItems';
import { addProductOnce, createOrder, renameOrder, deleteOrder, changeQuantity, observeLines } from '../services/orders';

const currency = new Intl.NumberFormat('ru-RU', {style:'currency', currency:'USD'});
const money = cents => currency.format(cents / 100);
import '../styles/cart.css';

function AddSelectedProduct({uid, id, actionId, onFinish}) {
  const {data, error, deleted} = useItem(id);
  const started = useRef(false);
  useEffect(() => {
    if (!data || started.current) return;
    started.current = true;
    addProductOnce(uid, data, actionId, sessionStorage.getItem('cart-selection:' + uid))
      .then(orderId => onFinish(orderId, 'Товар добавлен.'))
      .catch(failure => onFinish(null, failure.message));
  }, [uid, data, actionId, onFinish]);
  return <p role="status">{error || (deleted ? 'Товар удалён.' : 'Добавляем товар…')}</p>;
}

function ProductChoice({id, add, disabled}) {
  const {data,error,loading} = useItem(id);
  if (!data) return <p role="status">{error || (loading ? 'Загрузка товара…' : 'Товар недоступен')}</p>;
  return <div className="cart-choice">
    {data.thumbnail && <img src={data.thumbnail} alt="" />}
    <div><strong>{data.title}</strong><small>{money(Math.round(data.price * 100))}</small></div>
    <button className="primary" disabled={disabled} onClick={() => add(data)}>Добавить в корзину</button>
  </div>;
}

function OrderEditor({uid, order, productId, run, pending}) {
  const [name,setName] = useState(order.name);
  const [lines,setLines] = useState(null);
  const [error,setError] = useState('');
  const [confirm,setConfirm] = useState(false);
  useEffect(() => observeLines(uid,order.id,setLines,e => setError(e.message)),[uid,order.id]);
  const change = (item,delta) => run(() => changeQuantity(uid,order.id,item,delta),'Состав заказа обновлён.');
  return <div className="cart-layout">
    <section className="cart-panel" aria-label="Содержимое корзины">
      <h2>{order.name}</h2>
      {productId && <ProductChoice id={productId} add={p => change(p,1)} disabled={pending} />}
      {error && <p role="alert">{error}</p>}
      {!lines && !error && <p>Загрузка товаров…</p>}
      {lines?.length === 0 && <p>В корзине пока пусто.</p>}
      <ul className="cart-lines">{lines?.map(line => <li key={line.id}>
        <span className="cart-thumb">{line.thumbnail ? <img loading="lazy" alt="" src={line.thumbnail}/> : <span aria-hidden="true">◇</span>}</span>
        <div className="cart-product"><Link to={'/items/'+line.id}>{line.title}</Link><small>{money(line.unitCents)} за шт.</small></div>
        <div className="cart-stepper">
          <button disabled={pending} onClick={() => change(line,-1)} aria-label={'Убрать единицу '+line.title}>−</button>
          <span>{line.quantity}</span>
          <button disabled={pending || line.quantity >= 999} onClick={() => change(line,1)} aria-label={'Добавить единицу '+line.title}>+</button>
        </div>
        <strong className="cart-cost">{money(line.quantity * line.unitCents)}</strong>
      </li>)}</ul>
      <Link className="action" to="/items">В каталог</Link>
    </section>
    <aside className="cart-panel cart-summary">
      <h2>Итого</h2><p className="cart-total">{money(order.totalCents)}</p>
      <p>Товаров в корзине: {order.quantity}</p>
      <details><summary>Управление корзиной</summary>
        <form onSubmit={e => {e.preventDefault(); run(() => renameOrder(uid,order.id,name),'Название сохранено.');}}>
          <label>Название<input required maxLength={80} value={name} onChange={e => setName(e.target.value)} /></label>
          <button disabled={pending}>Сохранить</button>
        </form>
        {confirm ? <div className="links"><button disabled={pending} onClick={() => run(() => deleteOrder(uid,order.id),'Корзина удалена.')}>Подтвердить удаление</button>
          <button onClick={() => setConfirm(false)}>Отмена</button></div> :
          <button className="cart-delete" onClick={() => setConfirm(true)}>Удалить корзину</button>}
      </details>
    </aside>
  </div>;
}

export default function Orders() {
  const {user} = useAuth();
  const {orders,loading,error} = useOrders(user.uid);
  const [params, setParams] = useSearchParams();
  const productId = params.get("product");
  const [name,setName] = useState('');
  const [selected,select] = useState(() => sessionStorage.getItem('cart-selection:' + user.uid) || '');
  const setSelected = useCallback(id => {
    select(id);
    sessionStorage.setItem('cart-selection:' + user.uid, id);
  }, [user.uid]);
  const [feedback,setFeedback] = useState('');
  const [pending,setPending] = useState(false);
  const active = orders?.find(o => o.id === selected) || orders?.[0];
  async function run(action, message) {
    setPending(true); setFeedback('');
    try { await action(); setFeedback(message); }
    catch (e) { setFeedback(e.message); }
    finally { setPending(false); }
  }
  const finishAdd = useCallback((orderId, message) => {
    if (orderId) setSelected(orderId);
    setFeedback(message);
    setParams({}, {replace:true});
  }, [setSelected, setParams]);
  if (productId && params.get('add')) return <section><h1>Корзина</h1>
    <AddSelectedProduct key={params.get('add')} uid={user.uid} id={productId} actionId={params.get('add')} onFinish={finishAdd} />
    <Link to="/items">В каталог</Link></section>;
  async function createFirst(product) {
    await run(async () => {
      const id = await createOrder(user.uid, 'Моя корзина', product);
      setSelected(id);
      setParams({}, {replace:true});
    }, 'Товар добавлен.');
  }
  return <section className="cart-page"><header className="cart-header"><h1>Корзина</h1>
    <details className="cart-create"><summary>Новая корзина</summary><form onSubmit={e => {e.preventDefault(); run(async () => {
      const id = await createOrder(user.uid,name); setName(''); setSelected(id);
    },'Корзина создана.');}}>
      <label>Название корзины<input value={name} required maxLength={80} onChange={e => setName(e.target.value)} /></label>
      <button disabled={pending}>Создать</button>
    </form></details></header>
    <p role="status">{error || feedback || (pending ? 'Сохраняем…' : loading ? 'Загрузка заказов…' : '')}</p>
    {orders?.length === 0 && <section className="cart-panel"><h2>В корзине пока пусто</h2>
      {productId ? <ProductChoice id={productId} add={createFirst} disabled={pending}/> : <Link className="action primary" to="/items">Выбрать товары</Link>}
    </section>}
    {active && <>{orders.length > 1 && <label className="cart-picker">Выберите корзину<select value={active.id} onChange={e => setSelected(e.target.value)}>
      {orders.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}</select></label>}
      <OrderEditor key={active.id} uid={user.uid} order={active} productId={productId} run={run} pending={pending} /></>}
  </section>;
}
