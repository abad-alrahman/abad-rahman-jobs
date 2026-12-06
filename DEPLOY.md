# النشر على استضافة مجانية

## Render (مستحسن)
1. ارفع المجلد ده على ريبو GitHub (public أو private).
2. Render → New → Blueprint → اختار الريبو. ملف `render.yaml` بيظبط كل حاجة.
3. بعد أول نشر: Settings → Environment → انسخ قيمة `ADMIN_TOKEN` (هي اللي بتدخل بيها على `/admin`).
4. الرابط: `https://<name>.onrender.com`

ملاحظات الخطة المجانية: السيرفر بينام بعد ١٥ دقيقة من غير زيارات (أول فتحة بعد النوم بتاخد ~٣٠ ثانية)،
والقرص مؤقت — يعني بيانات المتقدمين بتتمسح مع كل إعادة نشر أو إعادة تشغيل. للعرض ده كفاية؛
للشغل الحقيقي: Disk مدفوع على Render أو قاعدة بيانات Postgres.

## Hugging Face Spaces (بديل بحساب واحد)
1. اعمل Space جديد نوعه Docker.
2. ارفع الملفات كلها (فيه `Dockerfile` جاهز) — لازم `README.md` بتاع الـSpace فيه:
   `sdk: docker` و `app_port: 3000`.
3. Secrets: `ADMIN_TOKEN` و`SESSION_SECRET`.
4. الرابط: `https://<user>-<space>.hf.space`

## VPS (لو حبيت دومين خاص بعدين)
`npm start` ورا nginx + pm2، وشهادة SSL من Let's Encrypt، ونسخة احتياطية يومية من `data/leads.db`.
