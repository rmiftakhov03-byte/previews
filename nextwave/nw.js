// Первый экран: прокрутка открывает ноутбук, потом на экране листаются наши сайты.
(() => {
  const $ = (s) => document.querySelector(s);
  const hero = $('.hero'), stage = $('.stage'), scene = $('.scene'), word = $('.word');
  const display = $('.display'), shots = [...document.querySelectorAll('.shot')];
  const name = $('#siteName'), note = $('#siteNote'), dock = $('.dock');
  const SITES = [['z-v-c.ru', 'Мастерская заточки, Москва'], ['zatochka-krasnogorsk.ru', 'Вторая точка, Красногорск']];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const ease = (k) => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const lerp = (a, b, k) => a + (b - a) * k;
  let cur = -1, ticking = false;

  function frame() {
    ticking = false;
    const run = hero.offsetHeight - innerHeight;
    const p = calm ? 1 : clamp(-hero.getBoundingClientRect().top / run);
    const open = ease(clamp(p / .24));
    scene.style.setProperty('--lid', lerp(-89, 7, open) + 'deg');
    scene.style.setProperty('--cam', lerp(-38, -7, open) + 'deg');
    scene.style.setProperty('--sc', lerp(.82, 1, open));
    scene.style.setProperty('--ty', (innerWidth < 600 ? lerp(-12, -4, open) : lerp(-34, -19, open)) + 'vh');
    word.style.setProperty('--p', p);
    stage.style.setProperty('--p', p);

    // Сайты по очереди: каждый пролистывается сверху донизу, между ними — смена кадра.
    const q = calm ? 0 : clamp((p - .27) / .7), seg = 1 / shots.length;
    const i = Math.min(shots.length - 1, Math.floor(q / seg));
    const local = ease(clamp((q - i * seg) / (seg * .88)));
    shots.forEach((img, n) => {
      img.style.opacity = n === i ? 1 : 0;
      if (n === i) img.style.setProperty('--sy', -(img.offsetHeight - display.clientHeight) * local + 'px');
    });
    const label = open < .98 ? -1 : i;
    if (label !== cur) {
      cur = label;
      name.textContent = label < 0 ? 'Наши сайты' : SITES[label][0];
      note.textContent = label < 0 ? 'Листайте — ноутбук откроется' : SITES[label][1];
    }
    dock.classList.toggle('off', hero.getBoundingClientRect().bottom > innerHeight * .6);
  }
  const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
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
