# React Router: каталог, кеширование и Firebase Auth

Существующий проект каталога DummyJSON дополнен авторизацией и Redux Toolkit.

## Запуск

Требуется Node.js 24.12+ (`nvm use` использует `.nvmrc`).

```sh
npm install
cp .env.example .env.local
npm run dev
```

Заполните `.env.local` значениями Web app configuration из Firebase Console → Project settings → Your apps. Используются переменные `VITE_FIREBASE_*` из `.env.example`. После изменения переменных перезапустите Vite. `.env.local` исключён из Git. Переменные Vite попадают в клиентский bundle: не добавляйте туда service account или приватные серверные ключи.

В Firebase Console:

1. Создайте проект и зарегистрируйте Web app.
2. В Authentication → Sign-in method включите Email/Password и Google; укажите support email для Google.
3. В Authentication → Settings → Authorized domains добавьте `localhost` и домен опубликованного приложения.
4. Скопируйте конфигурацию Web app в `.env.local`.

Без конфигурации каталог работает, а формы авторизации показывают инструкцию и блокируют отправку. Поддельная авторизация не используется.

## Маршруты и авторизация

Сохранены `/`, `/about`, `/items`, `/items/:id`, `/dashboard` и страница 404. Поиск записывается в URL с задержкой 300 мс. Фильтры, сортировка и пагинация читаются из URL. Сохранена ленивая загрузка страниц.

- `/login`: email/пароль и Google popup.
- `/signup`: email, пароль от 6 символов и подтверждение пароля.
- `/profile`: защищённая страница с email, UID и выходом.
- Неавторизованный посетитель возвращается после входа на исходный защищённый маршрут.
- `AuthProvider` и `useAuth` отслеживают `onAuthStateChanged`; первоначальная проверка сессии завершается до перенаправления.
- `browserLocalPersistence` сохраняет сессию после обновления страницы.
- NavBar меняется в зависимости от сессии. Ошибки входа и выхода отображаются пользователю.

Инициализация Firebase: `src/firebase.js`; операции Auth: `src/services/auth.js`; контекст: `src/context/AuthContext.jsx`.

## Redux Toolkit и кеширование

Redux Toolkit хранит данные в памяти. API-запросы находятся в сервисе, а хуки подключают слайсы к страницам.

- `catalog` хранит общий список для каталога и Dashboard. `fetchCatalog` загружает список, а `selectCatalog` читает его вместе со статусом.
- `itemDetails` хранит карточки по идентификатору. `fetchItemDetails` загружает карточку, а `selectItemDetails` выбирает запись по `id`.
- `itemMutation` хранит статус и ошибку последней операции. `mutateItem` выполняет создание, редактирование или удаление через API, затем перечитывает удалённый список и при редактировании карточку. Хук `useItemMutation` читает статус через `selectItemMutation`.

Мемоизированные селекторы в `catalogSelectors.js` используют `createSelector`. `selectCatalogItems` применяет изменения к исходному списку. `selectCatalogPage` рассчитывает выдачу, варианты фильтров и страницы. `selectDashboardStats` вычисляет статистику по минимальному рейтингу.

Свежие данные переиспользуются в течение пяти минут. Неудачная загрузка повторяется один раз автоматически, а после ошибки пользователь может повторить её вручную. Запоздавшие ответы отбрасываются по идентификатору запроса. Service Worker отдельно кеширует GET-запросы для офлайн-режима.

Добавить товар можно в каталоге, а отредактировать и удалить — в карточке. DummyJSON имитирует запись. Для демонстрации CRUD изменения сохраняются в localStorage текущего браузера и применяются поверх ответа API. Созданные товары получают локальные идентификаторы, доступны после перезагрузки и редактируются локально.

## Проверки

```sh
npm run lint
npm run build
```

Ручная проверка с настроенным Firebase:

1. Откройте `/profile` без сессии: ожидается `/login`.
2. Зарегистрируйтесь; проверьте несовпадающие пароли и занятый email.
3. Войдите по email/паролю и через Google.
4. Обновите `/profile`: email и UID сохраняются; выйдите и проверьте защиту маршрута.
5. Перейдите каталог → Dashboard → каталог: в Network нет повторного запроса списка в пределах 5 минут.
6. Откройте разные карточки быстро; проверьте поиск, фильтры, сортировку и пагинацию, в том числе после обновления URL.
7. Проверьте сообщения при недоступности API и пустом результате поиска.
8. Создайте товар, обновите страницу, отредактируйте его и удалите с подтверждением.
9. Откройте production-сборку через `npm run preview`. После активации Service Worker посетите каталог и карточку, отключите сеть и откройте их повторно. Переход на карточку без кеша открывает `/offline`. После восстановления сети проверьте возврат на исходный маршрут.

## Публикация

```sh
npm run build
```

Публикуйте папку `dist`. Конфигурация SPA для Vercel (`vercel.json`) и Netlify (`public/_redirects`) уже включена. Добавьте `VITE_FIREBASE_*` в переменные окружения хостинга **перед сборкой** и домен в Firebase Authorized domains.

Репозиторий проекта — [devhhkz-lang/routes](https://github.com/devhhkz-lang/routes). Приложение размещено на [Vercel](https://routes-puce.vercel.app).

## Документация

- https://firebase.google.com/docs/auth/web/start
- https://firebase.google.com/docs/auth/web/google-signin
- https://firebase.google.com/docs/auth/web/auth-state-persistence
- https://vite.dev/guide/env-and-mode

## Изображения

Фоны «Vice City 22» и «Vice City 27» взяты из [официальной галереи GTA VI](https://www.rockstargames.com/VI/media/screenshots). Изображения принадлежат Rockstar Games.
