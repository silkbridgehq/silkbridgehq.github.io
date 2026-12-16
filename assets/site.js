(() => {
'use strict';
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const HOVER = matchMedia('(hover: hover) and (pointer: fine)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const nav = $('.nav'), menuBtn = $('.menu-btn');
const setMenu = open => {
  nav.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
};
if (menuBtn) {
  menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });
  $$('#site-nav a').forEach(a => a.addEventListener('click', () => setMenu(false)));
}
const onScrollNav = () => nav && nav.classList.toggle('scrolled', scrollY > 30);
addEventListener('scroll', onScrollNav, { passive: true }); onScrollNav();

$$('[data-split]').forEach(el => {
  if (REDUCED) return;
  const walk = node => {
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(part); return; }
          const w = document.createElement('span'); w.className = 'w';
          const i = document.createElement('span'); i.textContent = part; w.append(i); frag.append(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && !n.classList.contains('w')) walk(n);
    });
  };
  el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
  walk(el); el.classList.add('split');
  $$('.w', el).forEach(w => w.setAttribute('aria-hidden', 'true'));
  $$('.w > span', el).forEach((s, i) => { s.style.transitionDelay = (i * 55) + 'ms'; });
});

const revealEls = $$('.reveal, .split');
if ('IntersectionObserver' in window && !REDUCED) {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: .12, rootMargin: '0px 0px -40px 0px' });
  revealEls.forEach((el, i) => {
    if (el.classList.contains('reveal')) el.style.transitionDelay = (i % 3) * 90 + 'ms';
    io.observe(el);
  });
} else revealEls.forEach(el => el.classList.add('in'));

const psteps = $$('.pstep');
if (psteps.length) {
  const bar = $('.process .bar i');
  let ticking = false;
  const upd = () => {
    ticking = false;
    let active = 0;
    psteps.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .6) active = i; });
    psteps.forEach((s, i) => s.classList.toggle('on', i === active));
    if (bar) {
      const first = psteps[0].getBoundingClientRect(), last = psteps[psteps.length - 1].getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (innerHeight * .6 - first.top) / (last.bottom - first.top)));
      bar.style.width = (p * 100) + '%';
    }
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });
  upd();
}

if (!REDUCED && HOVER) {
  $$('[data-tilt]').forEach(c => {
    c.addEventListener('mousemove', e => {
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.setProperty('--mx', x * 100 + '%'); c.style.setProperty('--my', y * 100 + '%');
      c.style.transform = `perspective(1200px) rotateY(${(x - .5) * 5}deg) rotateX(${(.5 - y) * 5}deg)`;
    });
    c.addEventListener('mouseleave', () => { c.style.transform = ''; });
  });
}

// sliding pill highlight: one dark pill moves behind the active item
const glide = (box, active) => {
  if (!box) return null;
  box.classList.add('glide');
  const pill = document.createElement('span'); pill.className = 'pill'; pill.setAttribute('aria-hidden', 'true');
  box.prepend(pill);
  let first = true;
  const place = () => {
    const el = active();
    if (!el) { pill.classList.remove('show'); return; }
    const r = el.getBoundingClientRect(), b = box.getBoundingClientRect();
    const x = r.left - b.left + box.scrollLeft - box.clientLeft, y = r.top - b.top + box.scrollTop - box.clientTop;
    if (first) { pill.style.transition = 'none'; }
    pill.style.width = r.width + 'px'; pill.style.height = r.height + 'px';
    pill.style.transform = `translate(${x}px,${y}px)`;
    pill.classList.add('show');
    if (first) { pill.offsetWidth; pill.style.transition = ''; first = false; }
  };
  addEventListener('resize', place); place();
  return place;
};
const chips = $('.chips');
if (chips) {
  const place = glide(chips, () => { const i = chips.querySelector('input:checked'); return i && i.nextElementSibling; });
  chips.addEventListener('change', place);
}
const subWrap = $('.subnav .wrap');
const subGlide = subWrap ? glide(subWrap, () => subWrap.querySelector('a.on')) : null;
const subLinks = $$('.subnav a');
if (subLinks.length) {
  const secs = subLinks.map(a => document.getElementById(a.getAttribute('href').slice(1)));
  const upd = () => {
    let cur = -1; secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < 240) cur = i; });
    subLinks.forEach((a, i) => a.classList.toggle('on', i === cur));
    if (subGlide) subGlide();
  };
  addEventListener('scroll', upd, { passive: true }); upd();
}

const demo = $('.demo ol');
if (demo) {
  const items = $$('li', demo);
  if (REDUCED) items.forEach(li => li.classList.add('on'));
  else {
    let i = 0, timer = null, visible = true;
    const step = () => {
      if (!visible || document.hidden) { timer = setTimeout(step, 800); return; }
      if (i < items.length) { items[i].classList.add('on'); i++; timer = setTimeout(step, i === 1 ? 900 : 1500); }
      else { timer = setTimeout(() => { items.forEach(li => li.classList.remove('on')); i = 0; timer = setTimeout(step, 700); }, 4200); }
    };
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(demo);
    timer = setTimeout(step, 600);
  }
}

const cv = $('#bridge');
if (cv && cv.getContext) {
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1, geo = null, running = false, visible = true;
  const parts = Array.from({ length: 34 }, (_, k) => ({ t: Math.random(), v: .035 + Math.random() * .05, lane: k % 3, s: .8 + Math.random() * 1.4 }));
  const resize = () => {
    dpr = Math.min(2, devicePixelRatio || 1);
    const r = cv.getBoundingClientRect(); W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const wide = W >= 900;
    const x0 = wide ? W * .44 : -W * .1, x1 = wide ? W * 1.08 : W * 1.1;
    const base = wide ? H * .78 : H * .9, h = wide ? H * .5 : H * .28;
    geo = { x0, x1, base, h };
    if (REDUCED) draw(0);
  };
  const arch = (t, lift = 0) => [geo.x0 + (geo.x1 - geo.x0) * t, geo.base - (geo.h + lift) * Math.sin(Math.PI * t)];
  let last = 0;
  function draw(now) {
    const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const { x0, x1, base, h } = geo;
    ctx.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) { const [x, y] = arch(i / 120, -k * h * .09); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.strokeStyle = `rgba(231,198,90,${.34 - k * .1})`; ctx.lineWidth = k ? 1 : 2; ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(231,198,90,.13)'; ctx.lineWidth = 1;
    for (let i = 1; i < 24; i++) { const t = i / 24, [x, y] = arch(t); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, base); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x0 - 40, base); ctx.lineTo(x1 + 40, base); ctx.stroke();
    ctx.strokeStyle = 'rgba(140,154,179,.22)'; ctx.lineWidth = 1.2;
    for (let r = 0; r < 2; r++) {
      ctx.beginPath();
      for (let x = x0 - 40; x <= x1 + 40; x += 8) {
        const y = base + 18 + r * 14 + Math.sin(x / 38 + now / 1400 + r) * 3.5;
        x === x0 - 40 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    parts.forEach(p => {
      p.t += p.v * dt; if (p.t > 1) p.t -= 1;
      const [x, y] = p.lane === 2 ? [x0 + (x1 - x0) * p.t, base - 1] : arch(p.t, -p.lane * h * .09);
      const fade = Math.sin(Math.PI * p.t);
      const g = ctx.createRadialGradient(x, y, 0, x, y, 7 * p.s);
      g.addColorStop(0, `rgba(255,236,170,${.85 * fade})`); g.addColorStop(1, 'rgba(255,236,170,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 7 * p.s, 0, Math.PI * 2); ctx.fill();
    });
    if (!REDUCED && visible && !document.hidden) requestAnimationFrame(draw); else running = false;
  }
  const start = () => { if (!running && !REDUCED) { running = true; last = 0; requestAnimationFrame(draw); } };
  resize(); addEventListener('resize', resize);
  cv.classList.add('ready');
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); }).observe(cv);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
  start();
}

const form = $('#chat-form');
if (form) {
  const TO = form.dataset.to;
  const errBox = $('#form-err');
  const labels = { name: 'Name', business: 'Business', industry: 'What the business does', email: 'Email', phone: 'Phone', website: 'Website', interest: 'Interested in', goal: 'Main thing to fix', times: 'Best times for a chat' };
  const required = ['name', 'business', 'industry', 'email'];
  const val = n => (form.elements.namedItem(n) && form.elements.namedItem(n).value || '').trim();
  form.addEventListener('submit', ev => {
    ev.preventDefault();
    if (form.elements.namedItem('botcheck').checked) return;
    const bad = [];
    required.forEach(n => {
      const el = form.elements.namedItem(n);
      let ok = !!val(n);
      if (n === 'email') ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val(n));
      el.setAttribute('aria-invalid', ok ? 'false' : 'true');
      if (!ok) bad.push(el);
    });
    if (bad.length) {
      errBox.textContent = 'Please fill in or check: ' + bad.map(el => labels[el.name] + (el.name === 'email' && val('email') ? ' (check the address)' : '')).join(', ') + '.';
      bad[0].focus();
      return;
    }
    errBox.textContent = '';
    const interest = (form.querySelector('input[name=interest]:checked') || {}).value || 'Not sure yet';
    const data = { name: val('name'), business: val('business'), industry: val('industry'), email: val('email'), phone: val('phone'), website: val('website'), interest, goal: val('goal'), times: val('times') };
    const subject = `Free 15-minute chat request: ${data.business}`;
    const body = 'Hi Jacob,\n\nI would like to book a free 15-minute chat.\n\n' +
      Object.entries(data).filter(([, v]) => v).map(([k, v]) => `${labels[k]}: ${v}`).join('\n') + '\n';
    const href = `mailto:${TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    const showMailto = () => {
      $('#done-text').value = `To: ${TO}\nSubject: ${subject}\n\n${body}`;
      $('#done-mail').href = href;
      form.hidden = true;
      const done = $('#done'); done.hidden = false;
      $('h2', done).focus();
      location.href = href;
    };
    const KEY = form.dataset.key;
    if (!KEY) { showMailto(); return; }
    const btn = form.querySelector('button[type=submit]');
    const btnHTML = btn.innerHTML;
    btn.style.minWidth = btn.offsetWidth + 'px';
    btn.disabled = true; btn.classList.add('sending'); btn.setAttribute('aria-busy', 'true');
    btn.innerHTML = '<span class="lbl"><span class="spin" aria-hidden="true"></span>Sending…</span>';
    const unsend = () => { btn.disabled = false; btn.classList.remove('sending'); btn.removeAttribute('aria-busy'); btn.innerHTML = btnHTML; btn.style.minWidth = ''; };
    fetch('https://api.web3forms.com/submit', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(Object.assign({ access_key: KEY, subject, from_name: 'Silk Bridge HQ website', replyto: data.email, botcheck: false },
        Object.fromEntries(Object.entries(data).map(([k, v]) => [labels[k], v]))))
    }).then(r => r.json()).then(j => {
      if (!j.success) throw new Error(j.message || 'failed');
      try { sessionStorage.setItem('sb_sent', '1'); } catch (e) {}
      location.href = form.dataset.thanks;
    }).catch(() => {
      unsend();
      errBox.textContent = "Sorry, that didn't go through. We've opened your email app with the message instead.";
      showMailto();
    });
  });
  const copyBtn = $('#copy-btn');
  if (copyBtn) copyBtn.addEventListener('click', async () => {
    const t = $('#done-text');
    try { await navigator.clipboard.writeText(t.value); }
    catch (e) { t.select(); document.execCommand('copy'); }
    copyBtn.textContent = 'Copied';
    setTimeout(() => { copyBtn.textContent = 'Copy the message'; }, 2200);
  });
  const pre = new URLSearchParams(location.search).get('plan');
  if (pre) { const r = form.querySelector(`input[name=interest][value="${CSS.escape(pre)}"]`); if (r) r.checked = true; }
}
const ADS = window.SB_ADS;
if (ADS && ADS.id) {
  const KEY = 'sb_cookies';
  const get = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  const set = v => { try { localStorage.setItem(KEY, v); } catch (e) {} };
  let loaded = false;
  const load = () => {
    if (loaded) return; loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    gtag('js', new Date()); gtag('config', ADS.id);
    const sc = document.createElement('script'); sc.async = true;
    sc.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ADS.id);
    document.head.appendChild(sc);
    let sent = null; try { sent = sessionStorage.getItem('sb_sent'); } catch (e) {}
    if (sent && ADS.label && /\/thanks\/?$/.test(location.pathname)) {
      gtag('event', 'conversion', { send_to: ADS.id + '/' + ADS.label });
      try { sessionStorage.removeItem('sb_sent'); } catch (e) {}
    }
  };
  const box = document.createElement('div');
  box.className = 'cookie'; box.setAttribute('role', 'region'); box.setAttribute('aria-label', 'Cookie choice');
  box.innerHTML = '<p>We\'d like to use Google Ads cookies to count which of our ads bring enquiries. Nothing else. <a href="/privacy/">Privacy policy</a></p>' +
    '<div><button type="button" class="btn" data-c="yes">Accept</button><button type="button" class="btn line" data-c="no">No thanks</button></div>';
  box.hidden = true;
  document.body.appendChild(box);
  box.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return;
    set(b.dataset.c); box.hidden = true;
    if (b.dataset.c === 'yes') load(); else if (loaded) location.reload();
  });
  const foot = document.querySelector('footer .base');
  if (foot) {
    const l = document.createElement('button'); l.type = 'button'; l.className = 'cookie-link'; l.textContent = 'Cookie settings';
    l.addEventListener('click', () => { box.hidden = false; box.querySelector('button').focus(); });
    foot.appendChild(l);
  }
  const c = get();
  if (c === 'yes') load(); else if (c !== 'no') box.hidden = false;
}
})();
