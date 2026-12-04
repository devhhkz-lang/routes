import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { selectItemChanges } from '../store/itemMutationSlice';
import { useOnline } from './useOnline';

export function useDebounce(value, delay = 300) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return settled;
}

export function useCatalogPage(search) {
  const changes = useSelector(selectItemChanges);
  const online = useOnline();
  const [attempt, retry] = useState(0);
  const [result, setResult] = useState({});
  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    if (Object.keys(changes).length) Object.assign(options, {
      method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(changes)
    });
    const key = {search, changes, attempt, online};
    fetch('/api/catalog' + search, options).then(async response => {
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (!controller.signal.aborted) setResult({...key, data, fromCache: response.headers.get('X-From-Cache') === 'true'});
    }).catch(() => {
      if (!controller.signal.aborted) setResult({...key, error:'Не удалось загрузить каталог.'});
    });
    return () => controller.abort();
  }, [search, changes, attempt, online]);
  const current = result.search === search && result.changes === changes && result.attempt === attempt && result.online === online;
  return {...(current ? result : {loading: true}), refetch: () => retry(n => n+1)};
}
