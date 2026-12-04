import { precacheAndRoute, cleanupOutdatedCaches, createHandlerBoundToURL } from 'workbox-precaching'
import { registerRoute, NavigationRoute } from 'workbox-routing'
import { CacheFirst, NetworkFirst } from 'workbox-strategies'
import { ExpirationPlugin } from 'workbox-expiration'
import { CacheableResponsePlugin } from 'workbox-cacheable-response'

const API_ORIGIN = "https://dummyjson.com"   // ваш API

// Обновление по кнопке
self.addEventListener('message', (e) => {
  if (e.data?.type === 'SKIP_WAITING') self.skipWaiting()
})

// Pre-cache app shell + удаление устаревших кэшей
cleanupOutdatedCaches()
// При сборке Workbox подставляет список файлов с версиями. При установке worker сохраняет их в Cache Storage.
precacheAndRoute(self.__WB_MANIFEST)

// SPA-навигация офлайн: любой маршрут отдаёт index.html,
// React Router сам нарисует /offline и другие страницы
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html')))

// 1) Cache-first: картинки/шрифты
registerRoute(
  ({ request }) => ['image', 'font'].includes(request.destination),
  new CacheFirst({
    // При совпадении URL CacheFirst сразу отдаёт сохранённый ресурс. При промахе обращается к сети.
    cacheName: 'static-assets-v1',
    plugins: [
      // 200 означает успешный ответ. Статус 0 возможен у непрозрачного ответа с другого сайта.
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 60, maxAgeSeconds: 30 * 24 * 3600 }),
    ],
  })
)

// 2) Network-first: ПУБЛИЧНЫЕ API-запросы (список + детали)
const markFromCache = {
  // Workbox вызывает этот обработчик, когда собирается вернуть сохранённый ответ.
  cachedResponseWillBeUsed: async ({ cachedResponse }) => {
    if (!cachedResponse) return cachedResponse
    // Копируем заголовки, чтобы пометить ответ для интерфейса, сохранив оригинал в кеше.
    const headers = new Headers(cachedResponse.headers)
    headers.set('X-From-Cache', 'true')
    return new Response(cachedResponse.body, {
      status: cachedResponse.status,
      statusText: cachedResponse.statusText,
      headers,
    })
  },
}

registerRoute(
  ({ url, request }) =>
    // Разрешаем внешний API товаров и маршрут каталога на домене приложения.
    (url.origin === API_ORIGIN || (url.origin === self.location.origin && url.pathname === '/api/catalog')) &&
    request.method === 'GET' &&
    !request.headers.has('Authorization') &&   // приватные данные не кэшируем
    !url.pathname.includes('/auth'),
  new NetworkFirst({
    // Ключом служит URL вместе с параметрами: у страниц 1 и 2 отдельные ответы.
    cacheName: 'api-public-v1',
    // После 4 секунд ожидания можно отдать копию. Если её нет, Workbox продолжит ждать сеть.
    networkTimeoutSeconds: 4,
    plugins: [
      // Свежий успешный ответ обновляет копию для этого URL. Ошибки сервера в кеш не записываем.
      new CacheableResponsePlugin({ statuses: [200] }),
      // Workbox ограничивает кеш 50 ответами и удаляет устаревшие записи по сроку в 7 дней.
      new ExpirationPlugin({ maxEntries: 50, maxAgeSeconds: 7 * 24 * 3600 }),
      markFromCache,
    ],
  })
)