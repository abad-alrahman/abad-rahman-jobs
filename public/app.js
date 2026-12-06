'use strict';
/* فورم التقديم: إرسال بدون إعادة تحميل الصفحة + كوبي رسالة الواتساب */

(function () {
  const form = document.querySelector('[data-apply]');
  if (form) {
    const errBox = form.querySelector('[data-error]');
    const btn = form.querySelector('button[type=submit]');
    const show = (msg) => {
      if (!errBox) return alert(msg);
      errBox.textContent = msg;
      errBox.hidden = false;
      errBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (errBox) errBox.hidden = true;
      const fd = new FormData(form);
      const data = Object.fromEntries(fd.entries());

      const name = (data.name || '').trim();
      const phone = String(data.phone || '').replace(/[^\d]/g, '').replace(/^20/, '0');
      if (name.length < 3) return show('اكتب الاسم بالكامل (٣ حروف على الأقل).');
      if (!/^01[0125]\d{8}$/.test(phone)) return show('رقم الموبايل مش مظبوط. اكتبه ١١ رقم ويبدأ بـ 010 أو 011 أو 012 أو 015.');
      if (!data.area) return show('اختار المنطقة من القائمة.');
      if (!data.vehicle) return show('اختار المركبة.');

      const qs = new URLSearchParams(location.search);
      const payload = {
        ...data,
        phone,
        utm_source: qs.get('utm_source') || '',
        utm_campaign: qs.get('utm_campaign') || '',
        utm_content: qs.get('utm_content') || '',
        utm_term: qs.get('utm_term') || '',
        fbclid: qs.get('fbclid') || '',
        referrer: document.referrer || '',
        landing: location.pathname + location.search,
      };

      if (btn) { btn.disabled = true; btn.dataset.label = btn.textContent; btn.textContent = 'بنسجّل الطلب...'; }
      try {
        const r = await fetch('/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        const out = await r.json().catch(() => ({}));
        if (!r.ok || !out.ok) throw new Error(out.error || 'حصلت مشكلة. جرّب تاني.');
        location.href = '/success/' + out.ref;
      } catch (err) {
        if (btn) { btn.disabled = false; btn.textContent = btn.dataset.label || 'ابعت الطلب'; }
        show(err.message || 'حصلت مشكلة في الاتصال. جرّب تاني.');
      }
    });
  }

  document.querySelectorAll('[data-copy]').forEach((b) => {
    b.addEventListener('click', async () => {
      const text = b.getAttribute('data-copy') || '';
      try {
        await navigator.clipboard.writeText(text);
        const old = b.textContent;
        b.textContent = 'اتنسخت ✓';
        setTimeout(() => (b.textContent = old), 2000);
      } catch {
        prompt('انسخ الرسالة دي:', text);
      }
    });
  });
})();
