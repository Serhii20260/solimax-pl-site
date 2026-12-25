# Деплой solimax.pl

Сайт обслуговується nginx: `server_name solimax.pl`, root `/var/www/solimax.pl`,
SPA лежить у `/var/www/solimax.pl/pl/`, API проксюється з `/pl-api/` на
`127.0.0.1:4010` (сервіс `solimax-pl-site-backend`, база
`/home/solimax-pl-backend-site/prisma/dev.db`).

## Збірка й викладка

```bash
cd /home/solimax-pl-site
npm ci
npm run build

# копія поточного стану — робити ЗАВЖДИ
cp -a /var/www/solimax.pl /root/www-backup-$(date +%Y%m%d)

# атомарна підміна: спершу поруч, потім mv
rm -rf /var/www/solimax.pl/pl.new
cp -a dist /var/www/solimax.pl/pl.new

# ОБОВʼЯЗКОВО: перенести старі чанки вперед, не перезаписуючи нові.
# Чому — див. розділ «Старі чанки» нижче. Прапорець -n критичний:
# без нього старі файли затруть нову збірку.
cp -an /var/www/solimax.pl/pl/assets/. /var/www/solimax.pl/pl.new/assets/

chown -R www-data:www-data /var/www/solimax.pl/pl.new
find /var/www/solimax.pl/pl.new -type d -exec chmod 755 {} \;
find /var/www/solimax.pl/pl.new -type f -exec chmod 644 {} \;
mv /var/www/solimax.pl/pl /var/www/solimax.pl/pl.old
mv /var/www/solimax.pl/pl.new /var/www/solimax.pl/pl
```

## Старі чанки — крок постійний, не разовий

Імена файлів у `assets/` містять хеш вмісту, і кожен чанк усередині
посилається на спільний `index-*.js` по імені. Тому досить змінити один
рядок у `App.tsx` — і хеш головного чанка змінюється, а за ним
перейменовуються майже всі інші, хоч їхній код лишається побайтово тим
самим. У викладці 2026-09-09 так змінилось 20 імен із 25.

Наслідок: у клієнта, який тримав вкладку відкритою до викладки, старий
`index-*.js` уже завантажений у памʼять і проситиме СТАРІ імена. Якщо їх
у `/pl/assets/` немає — перехід на іншу сторінку падає на лінивому
завантаженні. Оновлення сторінки лікує (`index.html` іде з `no-cache`),
але клієнт про це не знає й бачить зламаний сайт.

Тому `cp -an` вище переносить попереднє покоління файлів у нову викладку.
Конфлікту бути не може: імена містять хеш, однакове імʼя означає однаковий
вміст. Старі вкладки доживають на старих файлах, нові відвідувачі беруть
нові. Ціна — кілька сотень кілобайт.

Набір накопичується від викладки до викладки. Раз на кілька місяців його
можна почистити — але тільки свідомо і не одразу після викладки, бо саме
тоді старі вкладки ще живі.

## Відкат

```bash
rm -rf /var/www/solimax.pl && cp -a /root/www-backup-YYYYMMDD/solimax.pl /var/www/ && systemctl reload nginx
```

## Перевірка після викладки

```bash
for r in / /dom /biznes /pompy-ciepla /finansowanie /kontakt /o-nas /anker /carport \
         /propozycje /calculator /admin/packages; do
  echo -n "$r "; curl -s -o /dev/null -w "%{http_code}\n" "https://solimax.pl/pl$r"
done
curl -sI https://solimax.pl/pl/uploads/  # аліас має працювати, не SPA-фолбек
```

## Чого не робити

- Не класти резервні копії конфігів у `/etc/nginx/sites-enabled/` — `nginx.conf`
  робить `include sites-enabled/*`, і копія підхопиться як робочий конфіг.
- Не міняти `location ^~ /pl/uploads/` на звичайний prefix: regex-локація для
  картинок перехопить його й віддасть SPA-фолбек замість файлу.
- `index.html` не кешувати (`no-cache`), інакше клієнти застрягнуть на старих
  іменах чанків.

## solimax.de (німецька збірка) — ЩЕ НЕ ВИКЛАДЕНО

Той самий код, варіант обирається змінною `VITE_SITE` (див. `src/lib/site.ts`):

```bash
npm run build      # solimax.pl -> dist/     (base /pl/, API /pl-api) — без змін
npm run build:de   # solimax.de -> dist-de/  (base /de/, API /de-api)
# у docker (Vite 7 потребує Node 20):
docker run --rm -v $PWD:/app -w /app node:20-alpine sh -c 'npm ci && npm run build:de'
```

Що відрізняє DE-збірку: мова de (+ en), ціни в EUR за **тестовим** курсом 4.25
(`src/lib/money.ts`), реквізити Solimax UG, сторінки /impressum, /datenschutz,
/agb, /widerrufsbelehrung, /vertrag-widerrufen, без адмінки, без Google Fonts
і без вбудованої Google-карти. Тексти правових сторінок — `src/content/de/*.md`
(копії затверджених чернеток з `yadro-core/docs/sajt-de/`).

Що потрібно на сервері перед викладкою (не зроблено):

* nginx `server_name solimax.de`: SPA у `/var/www/solimax.de/de/` з фолбеком
  на `/de/index.html`; редирект `/` -> `/de/`.
* `location /de-api/` -> той самий бекенд, що й `/pl-api/` (127.0.0.1:4010),
  з переписуванням `/de-api/` -> `/api/`. Через нього ж ходить консультант
  (`/de-api/consultant/ask`).
* `/de/uploads/` -> аліас на каталог завантажень PL (`/var/www/solimax.pl/pl/uploads/`),
  бо шляхи картинок у базі записані як `/pl/...` і на DE переписуються на `/de/...`.
* Крок «старі чанки» (`cp -an`) — так само, як для PL.

### solimax.de: ПДВ і калькулятор (25.12.2026)

* Ціни DE — нетто, показ за класом ПДВ (`src/lib/vat.ts`): `pv0` (§ 12 Abs. 3 UStG,
  «inkl. 0 % MwSt.» + ⓘ), `std19` (брутто 19 %), `b2b` («netto zzgl. MwSt. · nur für
  Gewerbekunden»). Перемикач «MwSt.: 0 % (PV) | 19 %» у шапці й кошику
  (localStorage `solimax_vat_mode`), одноразова смуга внизу після cookie-вибору
  (`solimax_vat_notice_seen`). У замовленні з pv0-позиціями в режимі 0 % —
  обов'язкове підтвердження § 12 Abs. 3; `vatMode`/`vatDeclaration` ідуть у заявку (meta).
* Калькулятор DE: ціна струму 0,37 €/kWh (BDEW 2026), Einspeisevergütung 0,078 €/kWh —
  `ENERGY_DE` у `src/lib/site.ts`.
* Бекенд: автоматичне підтвердження Widerruf клієнтові (source `widerruf_de`) —
  через наявний SMTP (`SMTP_*`); необов'язково `WIDERRUF_FROM` (адреса відправника).
