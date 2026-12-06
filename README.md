# بوابة مسار — Masar Web Proxy

خدمة ويب بروكسي سريعة وآمنة مبنية بـ Next.js (Node.js) تدعم 10 محركات بحث، **وضع التصفح المباشر بدون إطار (Direct Mode)**، وضع ملء الشاشة (Full Screen)، إعادة كتابة الروابط والنماذج تلقائياً، والوضع الآمن بدون سكربتات.

## المميزات الأساسية
- **وضع التصفح المباشر (بدون `iframe`):** يفتح المواقع بملء الصفحة مباشرة مع شريط تحكم عائم قابل للطي في الزاوية للبحث والرجوع للرئيسية، مما يتجاوز شاشات التحذير المتكررة على الاستضافات المجانية مثل DOM Cloud.
- **وضع الإطار المعزول (Framed Mode):** يعرض المواقع داخل إطار محمي مع شريط تنقل علوي وزر «ملء الشاشة» (`Esc` للخروج).
- **10 محركات بحث:** DuckDuckGo، Google، Bing، DuckDuckGo خفيف، Brave، Yahoo، Yandex، Ecosia، ويكيبيديا العربية، وYouTube.

---

## التشغيل على DOM Cloud (Phusion Passenger)

في صفحة **Deploy** الخاصة بموقعك على DOM Cloud، استخدم السكريبت التالي:

```yaml
source: 'https://github.com/YOUR_USERNAME/YOUR_REPO'
nginx:
  root: public_html/public
  passenger:
    enabled: 'on'
    app_env: production
    app_start_command: 'env PORT=$PORT node app.js'
  locations:
    - match: /_next/static/
      alias: public_html/.next/static/
commands:
  - 'echo "NEXT_PUBLIC_SITE_URL=\"https://${DOMAIN}\"" > .env'
  - 'npm install --no-audit --no-fund'
  - 'NODE_OPTIONS="--max-old-space-size=1024" npm run build'
```

> **ملاحظة:** الوضع المباشر (المفعّل افتراضياً) يحل مشكلة شاشة التحذير السوداء المتكررة داخل الإطار على DOM Cloud. أما إذا منعت الباقة المجانية في DOM Cloud الاتصال الخارجي بالمواقع بسبب ميزة `firewall`، فاستخدم **Render.com (Docker)** أو **نفق IPv4 ثابت** كما بالأسفل.

---

## الربط بنفق يعطي عنوان IPv4 ثابت (`tunnel.sh`)

لتشغيل بوابة مسار على أي جهاز (كمبيوتر، Termux على أندرويد، أو VPS) وربطها بنفق يمنحك عنوان **`IPv4:Port` ثابت**:

### 1. عبر Playit.gg (مجاني ويعطي IPv4 ثابت — موصى به)
1. ثبّت أداة `playit` من [playit.gg/download](https://playit.gg/download).
2. من لوحة Playit أنشئ نفق **TCP** يوجّه إلى `127.0.0.1:3000` (سيعطيك عنوان `IPv4:Port` ثابت).
3. شغّل المشروع والنفق بأمر واحد:
   ```bash
   TUNNEL_PROVIDER=playit npm run start:tunnel
   ```

### 2. عبر Bore أو Pinggy أو SSH Reverse Tunnel
```bash
# Bore (يعطي عنوان IPv4:Port مباشر)
TUNNEL_PROVIDER=bore npm run start:tunnel

# Pinggy (بدون تثبيت أدوات إضافية)
TUNNEL_PROVIDER=pinggy npm run start:tunnel

# نفق SSH عكسي عبر أي VPS يملك IPv4 ثابت
TUNNEL_PROVIDER=ssh SSH_TARGET=user@YOUR_VPS_IPV4 REMOTE_PORT=8080 npm run start:tunnel
```

---

## التشغيل على Render.com أو VPS عبر Docker (بدون جدار ناري خارجي)

المشروع يحتوي على `Dockerfile` و `render.yaml` جاهزين للنشر الفوري:

```bash
git clone https://github.com/YOUR_USERNAME/YOUR_REPO.git
cd YOUR_REPO
docker compose up -d --build
```

أو التشغيل المباشر بـ Node.js:

```bash
npm install
npm run build
HOST=0.0.0.0 PORT=3000 node app.js
```
