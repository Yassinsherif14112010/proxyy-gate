# بوابة مسار — Masar Web Proxy

خدمة ويب بروكسي سريعة وآمنة مبنية بـ Next.js تدعم 10 محركات بحث، إعادة كتابة الروابط والنماذج تلقائياً، والوضع الآمن بدون سكربتات، ومجهّزة للرفع على GitHub والتشغيل المباشر على VPS (بـ IP مباشر) أو Render.

## الرفع على GitHub

```bash
git init
git add .
git commit -m "Initial commit: Masar Web Proxy"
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

سيعمل الموقع مباشرةً على المنفذ `80` (يمكنك تعديل `"80:3000"` في `docker-compose.yml` لأي منفذ تريده).

## التشغيل بدون Docker (Node.js 20+)

```bash
npm install
npm run build
npx next start -H 0.0.0.0 -p 3000
```
