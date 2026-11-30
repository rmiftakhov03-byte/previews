// Знак NextWave: строка Anton, разрезанная волной. Верх светлый, низ синий; половины съезжаются, потом волна живёт.
const Mark = (() => {
  const INK = '#eceae5', ACC = '#2F4BFF';
  let LW = 1000;
  const measure = () => { const c = document.createElement('canvas').getContext('2d'); c.font = '230px Anton'; let x = 0; for (const ch of 'NEXTWAVE') x += c.measureText(ch).width + 4; LW = Math.ceil(x - 4); };
  const sine = (y, amp, ph) => { let d = ''; for (let k = 0; k <= 120; k++) { const x = -60 + (LW + 120) * k / 120; d += (k ? 'L' : 'M') + x.toFixed(1) + ' ' + (y - Math.sin(x / 500 * 2 * Math.PI + ph) * amp).toFixed(2); } return d; };
  const word = (f) => `<text x="0" y="220" font-family="Anton" font-size="230" letter-spacing="4" fill="${f}">NEXTWAVE</text>`;
  const halves = (id, gap, top = INK) => `<defs><clipPath id="${id}a"><path/></clipPath><clipPath id="${id}b"><path/></clipPath></defs>
    <g clip-path="url(#${id}a)"><g>${word(top)}</g></g><g clip-path="url(#${id}b)"><g>${word(ACC)}</g></g>`;
  function set(svg, gap, amp, ph, tx = 0, bx = 0) {
    const [ca, cb] = svg.querySelectorAll('clipPath path'), [ga, gb] = svg.querySelectorAll('g[clip-path] > g');
    ca.setAttribute('d', sine(137 - gap / 2, amp, ph) + `L${LW + 60} -400L-60 -400Z`);
    cb.setAttribute('d', sine(137 + gap / 2, amp, ph) + `L${LW + 60} 700L-60 700Z`);
    ga.setAttribute('transform', `translate(${tx.toFixed(1)} 0)`); gb.setAttribute('transform', `translate(${bx.toFixed(1)} 0)`);
  }
  // Живой шов под «Следующая волна»: несколько волн разной длины, рисунок не повторяется.
  const chop = (u, t, p) => .5 * Math.sin(u * 7.2 + t * 1.1 + p[0]) + .32 * Math.sin(u * 16.3 - t * 1.7 + p[1]) + .14 * Math.sin(u * 37 + t * 2.6 + p[2]);
  function seam(path, t, k, p) {
    const n = Math.max(2, Math.round(90 * k)); let d = '';
    for (let i = 0; i <= n; i++) { const u = k * i / n; d += (i ? 'L' : 'M') + (u * 640).toFixed(1) + ' ' + (22 - 16 * chop(u, t, p)).toFixed(2); }
    path.setAttribute('d', d);
  }
  return { measure, halves, set, seam, get LW() { return LW; } };
})();

// Первый экран: знак, прокрутка открывает ноутбук, на экране — иконки наших сайтов.
(() => {
  const $ = (s) => document.querySelector(s);
  const hero = $('.hero'), scene = $('.scene'), band = $('#band'), seamPath = $('#seam');
  const name = $('#siteName'), note = $('#siteNote'), dock = $('.dock');
  const desk = $('#desk'), win = $('#win'), wimg = $('#wimg'), wscroll = $('#wscroll'), addr = $('#addr');
  const SITES = [['zvc', 'z-v-c.ru', 'Мастерская заточки, Москва', 6125], ['kr', 'zatochka-krasnogorsk.ru', 'Вторая точка, Красногорск', 6731],
    ['zebra', 'Шале Zebra', 'Аренда шале, Мерибель', 6116], ['pharm', 'Axivita Pharm', 'Фармкомпания, Вена', 5610], ['log', 'Axivita Logistics', 'Фармлогистика', 5297]];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const ease = (k) => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const eo = (k) => 1 - Math.pow(1 - k, 4);
  const lerp = (a, b, k) => a + (b - a) * k;
  let ticking = false, opened = null, ready = false;

  function frame() {
    ticking = false;
    const run = hero.offsetHeight - innerHeight;
    const p = calm ? 1 : clamp(-hero.getBoundingClientRect().top / run);
    const open = calm ? 1 : ease(clamp(p / .62));
    const lid = lerp(-89, 6, open), cam = lerp(-38, -6, open);
    scene.style.setProperty('--lid', lid + 'deg');
    scene.style.setProperty('--cam', cam + 'deg');
    scene.style.setProperty('--sc', lerp(.74, 1, open));
    scene.style.setProperty('--sho', clamp((open - .4) / .6));
    scene.style.setProperty('--shy', lerp(100, 112, open) + '%');
    scene.style.setProperty('--ty', (innerWidth < 600 ? lerp(-6, 2, open) : lerp(-26, -14, open)) + 'vh');
    // Safari не всегда прячет обратную сторону в 3D — показываем нужную грань сами.
    scene.classList.toggle('shut', lid + cam < -90);
    const r = open > .97;
    if (r !== ready) { ready = r; scene.classList.toggle('ready', r); label(); }
    dock.classList.toggle('off', hero.getBoundingClientRect().bottom > innerHeight * .6);
  }
  function label() {
    if (!ready) { name.textContent = 'Листайте'; note.textContent = 'ноутбук откроется'; return; }
    if (opened == null) { name.textContent = 'Наши сайты'; note.textContent = 'нажмите на иконку на экране'; return; }
    name.textContent = SITES[opened][1]; note.textContent = SITES[opened][2] + ' · листайте внутри экрана';
  }
  function openSite(i) {
    const [k, dom, , h] = SITES[i];
    opened = i; wimg.src = `img/full-${k}-d.webp`; wimg.height = h; wimg.alt = `Сайт ${dom} целиком`;
    addr.textContent = dom; desk.hidden = true; win.hidden = false; wscroll.scrollTop = 0; wscroll.focus({ preventScroll: true }); label();
  }
  function home() { opened = null; win.hidden = true; desk.hidden = false; label(); desk.querySelector('.app')?.focus({ preventScroll: true }); }
  desk.addEventListener('click', (e) => { const b = e.target.closest('.app'); if (b) openSite(+b.dataset.i); });
  $('#back').addEventListener('click', home);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && opened != null) home(); });

  const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', req, { passive: true });
  addEventListener('resize', req);

  // Знак в герое, в углу и в подвале
  const marks = [['band', 'bs', 10], ['navmark', 'nm', 12], ['footmark', 'fm', 10]].map(([id, key, gap]) => ({ svg: document.getElementById(id), key, gap })).filter((m) => m.svg);
  const ph = [Math.random() * 6, Math.random() * 6, Math.random() * 6];
  const start = () => {
    Mark.measure();
    for (const m of marks) { m.svg.setAttribute('viewBox', `-4 0 ${Mark.LW + 8} 262`); m.svg.innerHTML = Mark.halves(m.key, m.gap); Mark.set(m.svg, m.gap, 16, 0); }
    const seen = new Map(marks.map((m) => [m.svg, true]));
    marks.forEach((m) => new IntersectionObserver(([e]) => seen.set(m.svg, e.isIntersecting)).observe(m.svg));
    const t0 = performance.now(), off = Mark.LW + 200;
    const loop = (now) => {
      const t = (now - t0) / 1000, k = calm ? 1 : eo(clamp((t - 1) / 1.2));
      for (const m of marks) {
        if (!seen.get(m.svg) || m.key === 'nm') continue;
        const intro = m.key === 'bs' && !calm;
        const tx = intro ? -off * (1 - eo(clamp((t - .15) / 1.1))) : 0, bx = intro ? off * (1 - eo(clamp((t - .27) / 1.1))) : 0;
        const gap = intro ? m.gap + 40 * (1 - eo(clamp((t - 1) / .7))) : m.gap;
        const amp = 16 + k * (5 * Math.sin(now / 1700) + 3 * Math.sin(now / 730));
        Mark.set(m.svg, gap, amp, calm ? 0 : now / 1000 * .9 * k, tx, bx);
      }
      Mark.seam(seamPath, calm ? 0 : now / 1000, calm ? 1 : eo(clamp((t - .9) / .9)), ph);
      if (!calm) requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  };
  (document.fonts?.load ? document.fonts.load('230px Anton') : Promise.resolve()).then(start, start);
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
