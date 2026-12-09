# Медиа для персональной страницы

## Фото партнёра
assets/partner/photo.jpg — квадратное, от 600x600 px. Пока файла нет — сайт показывает инициалы.

## Фото мероприятий
assets/gallery/photos/ — файлы .jpg/.webp, ширина 1200–1600 px, вес до 300 КБ.
Подписи и порядок задаются в data/gallery.json (поле file).

## Видео
1) Через ВК (рекомендуется): в data/gallery.json у элемента видео задать
   "type": "vk", "oid": "<id владельца видео>", "id": "<id видео>".
   Ссылка вида https://vk.com/video-123456_789012 → oid=-123456, id=789012.
2) Локальный файл: положить .mp4 в assets/gallery/video/ и указать "file".
   Формат: H.264 + AAC, до 20 МБ на ролик.

## Отзывы
data/gallery.json → reviews: name, city, text, rating (1–5).
