# بوابة مسار — Masar Web Proxy

خدمة ويب بروكسي سريعة وآمنة مبنية بـ Next.js (Node.js) تدعم 10 محركات بحث، وضع ملء الشاشة (Full Screen)، إعادة كتابة الروابط والنماذج تلقائياً، والوضع الآمن بدون سكربتات.

## التشغيل على استضافة Node.js / cPanel (Phusion Passenger)

تم تضمين ملف **`app.js`** في المجلد الرئيسي ليعمل مباشرة مع Phusion Passenger:

1. اختر نوع التطبيق **Node.js** (يفضّل إصدار Node.js 20 أو 22).
2. اجعل ملف البدء (Application Startup File): **`app.js`**.
3. ارفع جميع ملفات المشروع داخل المجلد (مثل `public_html`).
4. شغّل تثبيت الحزم ثم البناء:
   ```bash
   npm install
   npm run build
   ```
5. اضغط **Restart** للتطبيق (ملاحظة: حتى لو لم تشغّل `npm run build` سيعمل `app.js` تلقائياً، لكن تشغيل البناء يجعله أسرع بكثير).

## الرفع على GitHub

```bash
git init
git add .
git commit -m "Masar Web Proxy"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

## التشغيل المباشر على VPS عبر Docker (يفتح على `http://YOUR_VPS_IP`)

```bash
git clone https://github.com/YOUR_USERNAME/YOUR_REPO.git
cd YOUR_REPO
docker compose up -d --build
```

## التشغيل المباشر بـ Node.js

```bash
npm install
npm run build
node app.js
```
