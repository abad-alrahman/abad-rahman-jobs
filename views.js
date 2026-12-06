'use strict';
const C = require('./content');
const { office, pay, areas, vehicles, availability, statuses, copy } = C;

const NOINDEX = process.env.DEMO_NOINDEX === '1';

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const LOGO = `<svg class="logo" viewBox="0 0 44 44" aria-hidden="true"><rect width="44" height="44" rx="12" fill="#c8102e"/><path d="M16.5 16.5v-1.8a5.5 5.5 0 0 1 11 0v1.8" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><rect x="11.5" y="16.5" width="21" height="16.5" rx="3.6" fill="#fff"/><path d="M11.5 23.4h21" stroke="#c8102e" stroke-width="2"/><circle cx="22" cy="27.4" r="2" fill="#c8102e"/></svg>`;

function header(active) {
  return `<header class="topbar">
  <a class="brand" href="/">
    ${LOGO}
    <span class="brand-text"><strong>${esc(office.name)}</strong><small>${esc(office.tagline)}</small></span>
  </a>
  <nav class="topnav">
    <a href="/jobs" class="${active === 'jobs' ? 'on' : ''}">المناطق</a>
    <a href="/#benefits">المزايا</a>
    <a href="/#faq">أسئلة</a>
  </nav>
  <div class="topbar-actions">
    <a class="phone" href="tel:${esc(office.phoneIntl)}" dir="ltr">${esc(office.phone)}</a>
    <a class="btn btn-sm btn-primary" href="/apply">قدّم دلوقتي</a>
  </div>
</header>`;
}

function footer() {
  return `<footer class="footer">
  <div class="footer-in">
    <div>
      <div class="brand footer-brand">${LOGO}<span class="brand-text"><strong>${esc(office.name)}</strong><small>${esc(office.tagline)}</small></span></div>
      <p class="muted">${esc(office.hours)} · <a href="tel:${esc(office.phoneIntl)}" dir="ltr">${esc(office.phone)}</a></p>
      <p class="muted small">الأرقام المعروضة متوسطات وليست وعدًا بدخل ثابت. الدخل بيتحدد بعدد الأوردرات والمنطقة والمركبة والمنصة.</p>
    </div>
    <div class="footer-links">
      <a href="/jobs">كل المناطق</a>
      <a href="/apply">فورم التقديم</a>
      <a href="/#faq">أسئلة متكررة</a>
      <a href="/admin">دخول المكتب</a>
    </div>
  </div>
</footer>`;
}

function layout({ title, desc, body, active = '', bodyClass = '', head = '' }) {
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${NOINDEX ? '<meta name="robots" content="noindex,nofollow">' : ''}
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="website">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/styles.css">
${head}
</head>
<body class="${bodyClass}">
${header(active)}
<main>${body}</main>
${footer()}
<div class="sticky-cta"><a class="btn btn-primary" href="/apply">قدّم دلوقتي — دقيقة واحدة</a></div>
<script src="/assets/app.js" defer></script>
</body>
</html>`;
}

function stats() {
  return `<div class="stat-grid">
    ${copy.stats
      .map(
        (s) => `<div class="stat"><div class="stat-big">${esc(s.big)}</div>
      <div class="stat-mid">${esc(s.small)}</div>
      <div class="stat-foot">${esc(s.foot)}</div></div>`
      )
      .join('')}
  </div>`;
}

function applyForm({ job = '', compact = false } = {}) {
  return `<form class="apply-form" method="post" action="/apply" data-apply ${compact ? 'data-compact' : ''}>
  <input type="hidden" name="job" value="${esc(job)}">
  <div class="hp"><label>سيب الخانة دي فاضية<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
  <div class="field">
    <label for="f-name">الاسم بالكامل</label>
    <input id="f-name" name="name" type="text" required minlength="3" maxlength="60" autocomplete="name" placeholder="مثال: محمد أحمد">
  </div>
  <div class="field">
    <label for="f-phone">رقم الموبايل (واتساب)</label>
    <input id="f-phone" name="phone" type="tel" required inputmode="tel" maxlength="15" autocomplete="tel" placeholder="01xxxxxxxxx" dir="ltr">
    <span class="hint">هنتواصل معاك على نفس الرقم ده.</span>
  </div>
  <div class="field">
    <label for="f-area">المنطقة اللي عايز تشتغل فيها</label>
    <select id="f-area" name="area" required>
      <option value="">اختار المنطقة</option>
      ${areas.map((a) => `<option value="${esc(a.slug)}">${esc(a.name)} — ${esc(a.city)}</option>`).join('')}
    </select>
  </div>
  <div class="field">
    <span class="label">المركبة</span>
    <div class="chips">
      ${vehicles
        .map(
          (v, i) => `<label class="chip"><input type="radio" name="vehicle" value="${esc(v.value)}" ${i === 0 ? 'required' : ''}>
        <span><strong>${esc(v.label)}</strong><small>${esc(v.note)}</small></span></label>`
        )
        .join('')}
    </div>
  </div>
  <div class="field">
    <span class="label">مواعيد الشغل</span>
    <div class="chips chips-3">
      ${availability
        .map(
          (a, i) => `<label class="chip chip-sm"><input type="radio" name="availability" value="${esc(a.value)}" ${i === 0 ? 'checked' : ''}>
        <span><strong>${esc(a.label)}</strong></span></label>`
        )
        .join('')}
    </div>
  </div>
  <div class="field">
    <label for="f-notes">حاجة تحب تقولها؟ (اختياري)</label>
    <input id="f-notes" name="notes" type="text" maxlength="200" placeholder="مثال: عندي خبرة سنة على موتوسيكل">
  </div>
  <button class="btn btn-primary btn-block" type="submit">ابعت الطلب</button>
  <p class="form-foot">بالضغط على ابعت، أنت موافق إن المكتب يتواصل معاك على الرقم ده بخصوص الوظيفة.</p>
  <p class="form-error" data-error hidden></p>
</form>`;
}

function home() {
  const body = `
<section class="hero">
  <div class="hero-media" aria-hidden="true"><div class="hero-photo"></div><div class="hero-shade"></div></div>
  <div class="hero-in">
    <p class="kicker"><span class="dot"></span> بنوظّف دلوقتي — القاهرة والجيزة</p>
    <h1>${esc(copy.heroTitle)}<br><span class="accent">مع مكتب عباد الرحمن</span></h1>
    <p class="lead">${esc(copy.heroSub)}</p>
    <div class="cta-row">
      <a class="btn btn-primary btn-lg" href="/apply">${esc(copy.heroCta)}</a>
      <a class="btn btn-ghost btn-lg" href="tel:${esc(office.phoneIntl)}">اتصل بينا <span dir="ltr">${esc(office.phone)}</span></a>
    </div>
    <div class="hero-note">التقديم مجاني · مفيش رسوم · مفيش مقدم</div>
  </div>
  ${stats()}
</section>

<section class="section" id="how">
  <div class="section-head">
    <h2>إزاي بتقدّم</h2>
    <p>تلات خطوات، من غير ورق ومن غير لف ودوران.</p>
  </div>
  <div class="steps">
    ${copy.steps.map((s, i) => `<div class="step"><div class="step-n">${['١', '٢', '٣'][i]}</div><h3>${esc(s.t)}</h3><p>${esc(s.d)}</p></div>`).join('')}
  </div>
</section>

<section class="section section-dark" id="benefits">
  <div class="section-head">
    <h2>بتاخد إيه</h2>
    <p>اللي بنوعد بيه، بنكتبه بالأرقام.</p>
  </div>
  <div class="benefits">
    ${copy.benefits.map((b) => `<div class="benefit"><h3>${esc(b.t)}</h3><p>${esc(b.d)}</p></div>`).join('')}
  </div>
  <p class="fine">الأرقام المعروضة متوسطات على أساس شغل الموتوسيكل، وبتختلف حسب المنطقة والمنصة وعدد الأوردرات. مفيش دخل ثابت مضمون.</p>
</section>

<section class="section" id="areas">
  <div class="section-head">
    <h2>بنشغّل فين</h2>
    <p>اختار منطقتك وشوف تفاصيل الشغل فيها.</p>
  </div>
  <div class="areas">
    ${areas.map((a) => `<a class="area-chip" href="/jobs/${esc(a.slug)}">${esc(a.name)}<small>${esc(a.city)}</small></a>`).join('')}
  </div>
</section>

<section class="section section-apply">
  <div class="apply-wrap">
    <div class="apply-copy">
      <h2>${esc(copy.formTitle)}</h2>
      <p>${esc(copy.formNote)}</p>
      <ul class="ticks">
        <li>مسؤول التوظيف بيكلمك على واتساب</li>
        <li>بتعرف سعر الأوردر قبل ما تبدأ</li>
        <li>مفيش رسوم تقديم ولا مقدم</li>
      </ul>
    </div>
    <div class="apply-card">${applyForm({})}</div>
  </div>
</section>

<section class="section" id="faq">
  <div class="section-head"><h2>أسئلة الناس بتسألها</h2></div>
  <div class="faq">
    ${copy.faq.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}
  </div>
</section>

<section class="cta-band">
  <div>
    <h2>جاهز تبدأ؟</h2>
    <p>املأ الفورم، والباقي علينا.</p>
  </div>
  <a class="btn btn-primary btn-lg" href="/apply">قدّم دلوقتي</a>
</section>`;

  return layout({
    title: `${office.name} — شغل دليفري ومندوب توصيل في القاهرة والجيزة`,
    desc: 'تقديم على وظيفة مندوب توصيل مع مكتب عباد الرحمن. فورم في دقيقة، ومسؤول التوظيف بيكلمك على واتساب. تحصيل أسبوعي وحافز ترحيب ٢٠٠٠ جنيه.',
    body,
    active: 'home',
  });
}

function jobsList() {
  const body = `<section class="page-head">
  <p class="kicker">كل المناطق</p>
  <h1>اختار منطقتك</h1>
  <p class="lead">كل منطقة ليها صفحة فيها تفاصيل الشغل. لو منطقتك مش موجودة، قدّم في الفورم وهنشوف أقرب منطقة ليك.</p>
</section>
<section class="section">
  <div class="areas areas-wide">
    ${areas
      .map(
        (a) => `<a class="area-card" href="/jobs/${esc(a.slug)}"><strong>مندوب توصيل — ${esc(a.name)}</strong><small>${esc(a.city)}</small><span class="area-go">شوف التفاصيل ←</span></a>`
      )
      .join('')}
  </div>
</section>`;
  return layout({
    title: `مناطق الشغل — ${office.name}`,
    desc: 'مناطق شغل مندوب التوصيل المتاحة مع مكتب عباد الرحمن في القاهرة والجيزة.',
    body,
    active: 'jobs',
  });
}

function jobPage(area) {
  const slug = area.slug;
  const body = `<section class="page-head page-head-job">
  <nav class="crumbs"><a href="/">الرئيسية</a> / <a href="/jobs">المناطق</a> / <span>${esc(area.name)}</span></nav>
  <h1>شغل دليفري ومندوب توصيل في ${esc(area.name)}</h1>
  <p class="lead">مكتب عباد الرحمن بيوظّف مناديب توصيل في ${esc(area.name)} — ${esc(area.city)}. التقديم أونلاين في دقيقة، ومسؤول التوظيف بيكلمك على واتساب في خلال ٢٤ ساعة.</p>
  <div class="job-facts">
    <div><span>سعر الأوردر</span><strong>من ٣٦ لـ ٦٠ جنيه</strong><small>بالموتوسيكل</small></div>
    <div><span>التحصيل</span><strong>كل أسبوع</strong><small>على المحفظة</small></div>
    <div><span>حافز الترحيب</span><strong>٢٠٠٠ جنيه</strong><small>للمنضمين الجدد</small></div>
  </div>
</section>
<section class="section section-apply">
  <div class="apply-wrap">
    <div class="apply-copy">
      <h2>قدّم على ${esc(area.name)}</h2>
      <p>الفورم بياخد دقيقة. اختار مركبتك ومواعيدك، والباقي مع مسؤول التوظيف.</p>
      <ul class="ticks">
        <li>شغل في منطقتك — مش محتاج تسافر</li>
        <li>دوام كامل أو بارت تايم</li>
        <li>سكن مجاني للمغتربين</li>
      </ul>
    </div>
    <div class="apply-card">${applyForm({ job: slug, compact: true })}</div>
  </div>
</section>
<section class="section">
  <div class="section-head"><h2>أسئلة عن الشغل في ${esc(area.name)}</h2></div>
  <div class="faq">
    ${copy.faq
      .slice(0, 5)
      .map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`)
      .join('')}
  </div>
</section>`;
  return layout({
    title: `شغل دليفري في ${area.name} — ${office.name}`,
    desc: `تقديم على وظيفة مندوب توصيل في ${area.name}. تحصيل أسبوعي، حافز ترحيب ٢٠٠٠ جنيه، وتأمين ضد الحوادث مع مكتب عباد الرحمن.`,
    body,
    active: 'jobs',
    head: `<script type="application/ld+json">${JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'JobPosting',
      title: `مندوب توصيل — ${area.name}`,
      description: `مندوب توصيل في ${area.name} مع مكتب عباد الرحمن. تحصيل أسبوعي، الدخل حسب عدد الأوردرات.`,
      employmentType: 'PART_TIME',
      hiringOrganization: { '@type': 'Organization', name: office.name, telephone: office.phoneIntl },
      jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: area.name, addressCountry: 'EG' } },
    })}</script>`,
  });
}

function applyPage(query) {
  const job = areas.find((a) => a.slug === query.get('job'));
  const body = `<section class="page-head">
  <p class="kicker">تقديم</p>
  <h1>${job ? `قدّم على ${esc(job.name)}` : 'قدّم على وظيفة مندوب توصيل'}</h1>
  <p class="lead">${esc(copy.formNote)}</p>
</section>
<section class="section section-tight">
  <div class="apply-card apply-card-wide">${applyForm({ job: job ? job.slug : '' })}</div>
</section>`;
  return layout({
    title: `فورم التقديم — ${office.name}`,
    desc: 'قدّم على وظيفة مندوب توصيل مع مكتب عباد الرحمن في دقيقة.',
    body,
  });
}

function successPage(lead) {
  const area = areas.find((a) => a.slug === lead.area);
  const msg = `أنا ${lead.name}، قدّمت على وظيفة مندوب توصيل. الرقم المرجعي: ${lead.ref}`;
  const body = `<section class="section success">
  <div class="success-card">
    <div class="check" aria-hidden="true">✓</div>
    <h1>${esc(copy.successTitle)}</h1>
    <p>${esc(copy.successBody)}</p>
    <div class="ref-box"><span>الرقم المرجعي</span><strong dir="ltr">${esc(lead.ref)}</strong></div>
    <dl class="receipt">
      <div><dt>الاسم</dt><dd>${esc(lead.name)}</dd></div>
      <div><dt>الموبايل</dt><dd dir="ltr">${esc(lead.phone)}</dd></div>
      <div><dt>المنطقة</dt><dd>${esc(area ? area.name : lead.area)}</dd></div>
      <div><dt>المركبة</dt><dd>${esc((vehicles.find((v) => v.value === lead.vehicle) || {}).label || lead.vehicle)}</dd></div>
    </dl>
    <div class="cta-row">
      <a class="btn btn-primary" href="tel:${esc(office.phoneIntl)}">اتصل بالمكتب <span dir="ltr">${esc(office.phone)}</span></a>
      <button class="btn btn-ghost" type="button" data-copy="${esc(msg)}">انسخ رسالة واتساب</button>
    </div>
    <p class="fine">لو حابب تسرّع، ابعت الرسالة دي على واتساب رقم المكتب.</p>
  </div>
</section>`;
  return layout({ title: `تم استلام طلبك — ${office.name}`, desc: 'تم استلام طلب التقديم.', body });
}

function errorPage(msg, code = 400) {
  const body = `<section class="section success"><div class="success-card">
  <h1>${esc(msg)}</h1>
  <p>ارجع للفورم وحاول تاني، أو اتصل بالمكتب على <a href="tel:${esc(office.phoneIntl)}" dir="ltr">${esc(office.phone)}</a>.</p>
  <a class="btn btn-primary" href="/apply">رجوع للفورم</a>
  </div></section>`;
  return layout({ title: 'خطأ — ' + office.name, desc: msg, body });
}

function notFound() {
  const body = `<section class="section success"><div class="success-card">
  <h1>الصفحة مش موجودة</h1><p>يمكن اللينك قديم. جرّب من الأول.</p>
  <a class="btn btn-primary" href="/">الرئيسية</a></div></section>`;
  return layout({ title: 'مش موجودة — ' + office.name, desc: 'صفحة غير موجودة', body });
}

/* ---------------- admin ---------------- */

function loginPage(err) {
  const body = `<section class="section admin-login">
  <form class="success-card" method="post" action="/admin/login">
    <h1>دخول المكتب</h1>
    <p>اكتب كلمة السر اللي في إعدادات الموقع.</p>
    ${err ? `<p class="form-error">${esc(err)}</p>` : ''}
    <div class="field"><label for="t">كلمة السر</label><input id="t" name="token" type="password" required autofocus></div>
    <button class="btn btn-primary btn-block">دخول</button>
  </form>
</section>`;
  return layout({ title: 'دخول المكتب — ' + office.name, desc: 'لوحة متابعة الطلبات', body });
}

function adminPage({ leads, counts, byArea, today, week, total, filter, q, statusFilter }) {
  const rows = leads
    .map((l) => {
      const area = areas.find((a) => a.slug === l.area);
      const st = statuses.find((s) => s.value === l.status) || statuses[0];
      return `<tr>
      <td><strong dir="ltr">${esc(l.ref)}</strong><br><small class="muted">${esc((l.created_at || '').slice(0, 16).replace('T', ' '))}</small></td>
      <td>${esc(l.name)}<br><a href="tel:${esc(l.phone)}" dir="ltr" class="muted">${esc(l.phone)}</a></td>
      <td>${esc(area ? area.name : l.area)}</td>
      <td>${esc((vehicles.find((v) => v.value === l.vehicle) || {}).label || l.vehicle)}</td>
      <td>${esc((availability.find((a) => a.value === l.availability) || {}).label || '')}</td>
      <td><span class="pill pill-${esc(l.status)}">${esc(st.label)}</span></td>
      <td class="td-actions">
        <form method="post" action="/admin/status">
          <input type="hidden" name="id" value="${l.id}">
          <input type="hidden" name="back" value="${esc(filter)}">
          <select name="status" onchange="this.form.submit()">
            ${statuses.map((s) => `<option value="${s.value}" ${s.value === l.status ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
          </select>
        </form>
      </td>
    </tr>`;
    })
    .join('');

  const body = `<section class="section admin">
  <div class="admin-head">
    <div>
      <h1>طلبات التقديم</h1>
      <p class="muted">آخر تحديث: ${esc(new Date().toLocaleString('ar-EG', { timeZone: 'Africa/Cairo' }))}</p>
    </div>
    <div class="admin-actions">
      <a class="btn btn-ghost btn-sm" href="/admin/export.csv">تصدير CSV</a>
      <a class="btn btn-ghost btn-sm" href="/admin/logout">خروج</a>
    </div>
  </div>

  <div class="kpis">
    <div class="kpi"><span>النهاردة</span><strong>${today}</strong></div>
    <div class="kpi"><span>آخر ٧ أيام</span><strong>${week}</strong></div>
    <div class="kpi"><span>الإجمالي</span><strong>${total}</strong></div>
    <div class="kpi"><span>اتعيّنوا</span><strong>${counts.hired || 0}</strong></div>
  </div>

  <div class="admin-split">
    <div class="admin-panel">
      <h2>حسب المنطقة</h2>
      ${byArea.length ? byArea.map((r) => `<div class="bar"><span>${esc((areas.find((a) => a.slug === r.area) || {}).name || r.area || '—')}</span><i style="--w:${Math.round((r.c / Math.max(...byArea.map((x) => x.c))) * 100)}%"></i><b>${r.c}</b></div>`).join('') : '<p class="muted">مفيش طلبات لسه.</p>'}
    </div>
    <div class="admin-panel">
      <h2>حسب الحالة</h2>
      ${statuses.map((s) => `<div class="bar"><span>${esc(s.label)}</span><i style="--w:${total ? Math.round(((counts[s.value] || 0) / total) * 100) : 0}%"></i><b>${counts[s.value] || 0}</b></div>`).join('')}
    </div>
  </div>

  <form class="admin-filters" method="get" action="/admin">
    <input type="search" name="q" value="${esc(q)}" placeholder="دور بالاسم أو الرقم أو المرجع">
    <select name="status">
      <option value="">كل الحالات</option>
      ${statuses.map((s) => `<option value="${s.value}" ${statusFilter === s.value ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
    </select>
    <button class="btn btn-sm btn-primary">فلتر</button>
  </form>

  <div class="table-wrap">
    <table class="leads">
      <thead><tr><th>المرجع</th><th>المتقدم</th><th>المنطقة</th><th>المركبة</th><th>المواعيد</th><th>الحالة</th><th>تغيير</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="7" class="muted">مفيش طلبات مطابقة.</td></tr>'}</tbody>
    </table>
  </div>
  <p class="fine">بيانات المتقدمين شخصية. متشاركهاش خارج المكتب، والرقم القومي مش بنطلبه في الفورم.</p>
</section>`;
  return layout({ title: 'لوحة الطلبات — ' + office.name, desc: 'لوحة متابعة طلبات التقديم', body });
}

module.exports = { home, jobsList, jobPage, applyPage, successPage, errorPage, notFound, loginPage, adminPage, esc };
