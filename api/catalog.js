// The upstream is fixed. Local demo edits affect only the requesting browser's result.
export function catalogPage(products, params, changes = {}) {
  const all = products.flatMap(product => {
    const edit = changes['item:' + product.id];
    return edit?.isDeleted ? [] : [{ ...product, ...edit, id: product.id }];
  });
  all.unshift(...Object.values(changes).filter(item => String(item.id).startsWith('local-') && !item.isDeleted));
  const options = field => [...new Set(all.map(item => item[field]).filter(Boolean))].sort();
  const q = (params.get('q') || '').trim().toLowerCase();
  const filtered = all.filter(item =>
    item.title.toLowerCase().includes(q) &&
    ['category', 'brand'].every(key => !params.get(key) || item[key] === params.get(key)) &&
    (!params.get('stock') || item.availabilityStatus === params.get('stock')) &&
    (!params.get('maxPrice') || item.price <= Number(params.get('maxPrice'))) &&
    (!params.get('minRating') || item.rating >= Number(params.get('minRating')))
  );
  const sort = params.get('sort');
  if (sort === 'price-asc') filtered.sort((a,b) => a.price - b.price);
  if (sort === 'price-desc') filtered.sort((a,b) => b.price - a.price);
  if (sort === 'rating-desc') filtered.sort((a,b) => b.rating - a.rating);
  const size = [12,24,48].includes(Number(params.get('size'))) ? Number(params.get('size')) : 12;
  const pages = Math.ceil(filtered.length / size);
  const page = Math.max(1, Math.min(Math.floor(Number(params.get('page'))) || 1, pages || 1));
  return { total: filtered.length, visible: filtered.slice((page-1)*size, page*size), page, pages,
    categories: options('category'), brands: options('brand'), stockOptions: options('availabilityStatus') };
}

export default async function catalog(req, res) {
  res.setHeader('Content-Type', 'application/json');
  if (!['GET','POST'].includes(req.method)) { res.statusCode = 405; return res.end('{}'); }
  try {
    let changes = {};
    if (req.method === 'POST') {
      let body = req.body;
      if (body === undefined) {
        body = '';
        for await (const chunk of req) body += chunk;
      }
      changes = typeof body === 'string' ? JSON.parse(body) : body;
    }
    const response = await fetch('https://dummyjson.com/products?limit=0', {signal: AbortSignal.timeout(10000)});
    if (!response.ok) throw new Error();
    const { products } = await response.json();
    res.end(JSON.stringify(catalogPage(products, new URL(req.url, 'http://localhost').searchParams, changes)));
  } catch {
    res.statusCode = 502;
    res.end(JSON.stringify({error: 'Не удалось загрузить каталог'}));
  }
}
