# SamuRay Tours

Публичный каталог авторских экскурсий SamuRay Tours по Токио.

## Frontend

GitHub Pages публикует `index.html` из ветки `main`, корень репозитория.

Текущий GitHub Pages URL:

`https://samuray-games.github.io/samuray-tours/`

Будущий кастомный домен:

`samuray.tours`

## Заявки

Форма находится прямо в `index.html`. Выбранный тур подставляется автоматически.

Текущий Google Apps Script Web App URL:

`https://script.google.com/macros/s/AKfycbztCYRPUfjdHesTP0hDl9WEwP_Uapj31sLkYH8mO89qvREswQ_5n5Ccv8rP2he66bPiHA/exec`

Если backend недоступен, фронтенд открывает письмо на `raykhalit@icloud.com` с заполненными данными заявки.

Backend находится в:

`backend/Code.gs`

Он должен:

1. отправлять новую заявку на `raykhalit@icloud.com`;
2. создавать запись в Notion CRM `Бронирования SamuRay Tours`.

## Secrets

Никогда не добавлять Notion token или другие секреты в `index.html` или публичный репозиторий.

В Google Apps Script использовать Script Properties:

- `NOTION_TOKEN`
- `NOTION_DATABASE_ID`

Текущий ID базы бронирований:

`cb03fce6-cc9f-4627-ad29-f5e1617c437b`

В текущей CRM значение источника каталога сохраняется как `Источник = Каталог`, а `Каталог SamuRay Tours` дополнительно записывается в `Платформа / номер` и `Особые запросы`, потому что отдельного select-значения `Каталог SamuRay Tours` пока нет.

## GitHub Pages

Если Pages ещё не включён:

`Settings -> Pages -> Build and deployment -> Deploy from a branch -> main -> /(root) -> Save`

После включения проверить каталог, фильтры, карточки, подробности, форму и мобильную верстку.

## Язык каталога

Русский открывается при первом посещении. Прямая английская ссылка:
`https://samuray-games.github.io/samuray-tours/?lang=en`.
Язык может сочетаться с нужным маршрутом: `?lang=en&tour=3d`.

Английские тексты хранятся в `assets/catalog-en-*.js`; ID, русские цены, длительность,
фотографии и интеграция заявок остаются в исходном каталоге. При изменении
видимого текста обновляйте соответствующую английскую строку. После локальной
сборки прогоните:

```sh
CATALOG_PREVIEW=http://127.0.0.1:4000/samuray-tours/ node scripts/smoke_catalog_locale.cjs
```

Проверка принимает только локальную витрину, имитирует успешную и неуспешную
заявки и не отправляет ничего в боевой backend или аналитику.

### Английские цены

В английской версии действуют отдельные утверждённые цены прямого бронирования в USD,
а не курсовой пересчёт российских цен. Источник: English USD Pricing Benchmark в Notion.
Таблица в assets/catalog-en-locale.js привязана к существующим ID и покрывает все 25 туров.
Для будущих туров без утверждённого тарифа предусмотрен текст «Request a quote in USD».
Русские цены не меняются.
