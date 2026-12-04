import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { selectItemChanges } from '../store/itemMutationSlice';
import { useOnline } from './useOnline';

export function useDebounce(value, delay = 300) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    // Каждый ввод запускает таймер. Очистка ниже отменяет старый, поэтому поиск ждёт паузу в наборе.
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return settled;
}

export function useCatalogPage(search) {
  // Redux хранит локальные правки товаров. Они определяют, отправим ли мы их вместе с запросом.
  const changes = useSelector(selectItemChanges);
  // Смена состояния сети входит в зависимости эффекта и запускает повторную загрузку.
  const online = useOnline();
  // Кнопка повтора увеличивает счётчик: так можно повторить тот же URL после ошибки.
  const [attempt, retry] = useState(0);
  const [result, setResult] = useState({});
  useEffect(() => {
    const controller = new AbortController();
    // По умолчанию fetch выполнит GET. Сигнал позволяет отменить запрос при смене страницы.
    const options = { signal: controller.signal };
    // При наличии правок сервер получает их в теле POST. Правило офлайн-кеша обслуживает только GET.
    if (Object.keys(changes).length) Object.assign(options, {
      method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(changes)
    });
    // Запоминаем, каким параметрам соответствует ответ, чтобы не показать данные предыдущего поиска.
    const key = {search, changes, attempt, online};
    // Например, search равен «?page=2»: сервер вернёт товары второй страницы в поле visible.
    fetch('/api/catalog' + search, options).then(async response => {
      // HTTP-ошибка вроде 404 сама по себе не отклоняет Promise от fetch. Передаём её в catch.
      if (!response.ok) throw new Error();
      const data = await response.json();
      // Заголовок добавляет Service Worker при чтении из кеша. setResult передаёт результат в React.
      if (!controller.signal.aborted) setResult({...key, data, fromCache: response.headers.get('X-From-Cache') === 'true'});
    }).catch(() => {
      if (!controller.signal.aborted) setResult({...key, error:'Не удалось загрузить каталог.'});
    });
    // React вызывает очистку перед новым запуском эффекта и при уходе со страницы.
    return () => controller.abort();
  }, [search, changes, attempt, online]);
  // Пока параметры ответа отличаются от текущих, страница показывает загрузку.
  const current = result.search === search && result.changes === changes && result.attempt === attempt && result.online === online;
  return {...(current ? result : {loading: true}), refetch: () => retry(n => n+1)};
}
