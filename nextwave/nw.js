// Первый экран: прокрутка открывает ноутбук, потом на экране по очереди листаются наши сайты.
(() => {
  const $ = (s) => document.querySelector(s);
  const hero = $('.hero'), stage = $('.stage'), scene = $('.scene'), word = $('.word');
  const display = $('.display'), shots = [...document.querySelectorAll('.shot')];
  const chips = [...document.querySelectorAll('.switch button')];
  const name = $('#siteName'), note = $('#siteNote'), dock = $('.dock');
  const SITES = [['z-v-c.ru', 'Мастерская заточки, Москва'], ['zatochka-krasnogorsk.ru', 'Вторая точка, Красногорск'],
    ['Zebra', 'Аренда шале, Мерибель'], ['Axivita Pharm', 'Фармкомпания, Вена'], ['Axivita Logistics', 'Фармлогистика']];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const OPEN = .14, START = .17, seg = (1 - START) / shots.length;
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const ease = (k) => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const lerp = (a, b, k) => a + (b - a) * k;
  let cur = -2, ticking = false, pick = 0;
  const run = () => hero.offsetHeight - innerHeight;

  function frame() {
    ticking = false;
    const p = calm ? 1 : clamp(-hero.getBoundingClientRect().top / run());
    const open = calm ? 1 : ease(clamp(p / OPEN));
    const lid = lerp(-89, 7, open), cam = lerp(-38, -7, open);
    scene.style.setProperty('--lid', lid + 'deg');
    scene.style.setProperty('--cam', cam + 'deg');
    scene.style.setProperty('--sc', lerp(.82, 1, open));
    scene.style.setProperty('--ty', (innerWidth < 600 ? lerp(-12, -4, open) : lerp(-34, -19, open)) + 'vh');
    // Safari не всегда прячет обратную сторону в 3D — показываем нужную грань сами.
    scene.classList.toggle('shut', lid + cam < -90);
    word.style.setProperty('--p', p);

    // Каждый сайт: сначала постоять на первом экране, потом спокойно пролистать около двух экранов вниз.
    const i = calm ? pick : Math.max(0, Math.min(shots.length - 1, Math.floor((p - START) / seg)));
    const local = calm ? 0 : ease(clamp(((p - START) - i * seg) / seg * 1.25 - .2));
    shots.forEach((img, n) => {
      img.style.opacity = n === i ? 1 : 0;
      if (n === i) {
        const max = Math.min(img.offsetHeight - display.clientHeight, display.clientHeight * 2.2);
        img.style.setProperty('--sy', -max * local + 'px');
      }
    });
    const label = open < .98 ? -1 : i;
    if (label !== cur) {
      cur = label;
      name.textContent = label < 0 ? 'Наши сайты' : SITES[label][0];
      note.textContent = label < 0 ? 'Листайте — ноутбук откроется' : SITES[label][1];
      chips.forEach((c, n) => c.setAttribute('aria-pressed', n === label));
      const bar = chips[0].parentNode, on = chips[label];
      if (on && bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2, behavior: 'smooth' });
      stage.classList.toggle('opened', label >= 0);
    }
    dock.classList.toggle('off', hero.getBoundingClientRect().bottom > innerHeight * .6);
  }
  const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  chips.forEach((c, n) => c.addEventListener('click', () => {
    if (calm) { pick = n; cur = -2; return frame(); }
    const top = hero.getBoundingClientRect().top + scrollY;
    scrollTo({ top: top + (START + n * seg + seg * .02) * run(), behavior: 'smooth' });
  }));
  addEventListener('scroll', req, { passive: true });
  addEventListener('resize', req);
  shots.forEach((img) => img.complete || img.addEventListener('load', req));
  frame();
})();

// Расчёт: база пакета, страницы сверх пакета по 6 000 ₽, затем надбавки в процентах.
(() => {
  const form = document.getElementById('calc'); if (!form) return;
  const pages = form.querySelector('#pages'), out = form.querySelector('#pagesOut');
  const label = document.getElementById('pagesLabel'), sumEl = document.getElementById('sum');
  const EXTRA = 6000, fmt = (n) => n.toLocaleString('ru-RU').replace(/ /g, ' ');
  const plural = (n, a, b, c) => { const m = n % 100, d = n % 10; return m > 10 && m < 20 ? c : d === 1 ? a : d > 1 && d < 5 ? b : c; };
  function render() {
    const t = form.querySelector('input[name=type]:checked');
    const inc = +t.dataset.pages, n = +pages.value, extra = Math.max(0, n - inc);
    let sum = +t.value + extra * EXTRA, pct = 0;
    form.querySelectorAll('.adds input:checked').forEach((c) => {
      if (c.dataset.perPage) sum += n * +c.dataset.perPage;
      else if (c.dataset.add) sum += +c.dataset.add;
      else pct += +c.dataset.pct;
    });
    sum = Math.round(sum * (1 + pct / 100) / 1000) * 1000;
    out.textContent = n;
    label.textContent = n <= inc ? `Страниц: ${n} ${plural(n, 'входит', 'входят', 'входят')} в цену`
      : `Страниц: ${inc} входят в цену, остальные по ${fmt(EXTRA)} ₽`;
    sumEl.textContent = fmt(sum);
  }
  form.addEventListener('input', render);
  form.querySelectorAll('input[name=type]').forEach((r) => r.addEventListener('change', () => {
    if (+pages.value < +r.dataset.pages || r.dataset.pages === '5') pages.value = r.dataset.pages; render();
  }));
  render();
})();
