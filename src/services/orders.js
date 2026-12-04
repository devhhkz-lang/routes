import { auth } from '../firebase';

const keyFor = uid => 'shopping-orders:v1:' + uid;
const updated = 'shopping-orders-updated';

function read(uid) {
  if (!uid || auth?.currentUser?.uid !== uid) throw new Error('Войдите в аккаунт.');
  const raw = localStorage.getItem(keyFor(uid));
  return raw === null ? [] : JSON.parse(raw);
}

async function edit(uid, apply) {
  const key = keyFor(uid);
  function commit() {
    const orders = read(uid);
    const result = apply(orders);
    localStorage.setItem(key, JSON.stringify(orders));
    window.dispatchEvent(new CustomEvent(updated, {detail:key}));
    return result;
  }
  return navigator.locks ? navigator.locks.request(key, commit) : commit();
}

function observe(uid, next, fail) {
  const key = keyFor(uid);
  function refresh() {
    try { next(read(uid)); } catch (error) { fail(error); }
  }
  function onStorage(event) {
    if (event.key === null || event.key === key) refresh();
  }
  function onUpdate(event) {
    if (event.detail === key) refresh();
  }
  window.addEventListener('storage', onStorage);
  window.addEventListener(updated, onUpdate);
  refresh();
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(updated, onUpdate);
  };
}

export function observeOrders(uid, next, fail) {
  return observe(uid, orders => next(orders.map(({lines, ...order}) => ({
    ...order, totalCents:lines.reduce((sum,row) => sum + row.unitCents * row.quantity,0),
    quantity:lines.reduce((sum,row) => sum + row.quantity,0)
  }))), fail);
}

export function observeLines(uid, id, next, fail) {
  return observe(uid, orders => next(orders.find(order => order.id === id)?.lines || []), fail);
}

function validName(name) {
  const value = name.trim();
  if (!value || value.length > 80) throw new Error('Введите название длиной от 1 до 80 символов.');
  return value;
}

function productLine(product) {
  const unitCents = Math.round(product.price * 100);
  if (!Number.isSafeInteger(unitCents) || unitCents < 0) throw new Error('Проверьте цену товара.');
  return {id:String(product.id), title:product.title, thumbnail:product.thumbnail || '', unitCents, quantity:1};
}

function getOrder(orders, id) {
  const order = orders.find(entry => entry.id === id);
  if (!order) throw new Error('Корзина удалена.');
  return order;
}

export function createOrder(uid, name, product) {
  return edit(uid, orders => {
    const id = crypto.randomUUID();
    orders.unshift({id, name:validName(name), createdAt:Date.now(), lines:product ? [productLine(product)] : []});
    return id;
  });
}

export function renameOrder(uid, id, name) {
  return edit(uid, orders => { getOrder(orders,id).name = validName(name); });
}

export function deleteOrder(uid, id) {
  return edit(uid, orders => {
    const index = orders.findIndex(order => order.id === id);
    if (index >= 0) orders.splice(index,1);
  });
}

export function changeQuantity(uid, id, product, delta) {
  return edit(uid, orders => {
    const {lines} = getOrder(orders,id);
    const index = lines.findIndex(row => row.id === String(product.id));
    const quantity = (lines[index]?.quantity || 0) + delta;
    if (!Number.isInteger(delta) || !delta || quantity < 0 || quantity > 999)
      throw new Error('Проверьте количество (до 999 шт.).');
    if (!quantity) lines.splice(index,1);
    else if (index < 0) lines.push({...productLine(product), quantity});
    else lines[index].quantity = quantity;
  });
}

export function addProductOnce(uid, product, actionId, selectedId) {
  return edit(uid, orders => {
    const previous = orders.find(order => order.lastAddAction === actionId);
    if (previous) return previous.id;
    let order = orders.find(entry => entry.id === selectedId) || orders[0];
    if (!order) {
      order = {id:crypto.randomUUID(), name:'Моя корзина', createdAt:Date.now(), lines:[]};
      orders.unshift(order);
    }
    const line = order.lines.find(entry => entry.id === String(product.id));
    if (line) {
      if (line.quantity >= 999) throw new Error('В корзине уже 999 единиц этого товара.');
      line.quantity++;
    } else {
      order.lines.push(productLine(product));
    }
    order.lastAddAction = actionId;
    return order.id;
  });
}
