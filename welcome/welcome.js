/* The welcome page (v1.26.0): first visit in a browser, before the app. js/gate.js decides who sees it. It saves nothing. */
'use strict';
{
  const $ = id => document.getElementById(id);
  const { P, WK, GC } = FMF_WELCOME;
  // Everything below is built from elements and text, never from markup strings. el for HTML, sv for the drawings.
  const fill = (e, at, kids) => {
    for (const [k, v] of Object.entries(at || {})) e.setAttribute(k, v);
    e.append(...kids.flat().filter(k => k || k === 0));
    return e;
  };
  const el = (t, at, ...kids) => fill(document.createElement(t), at, kids);
  const sv = (t, at, ...kids) =>
    fill(document.createElementNS('http://www.w3.org/2000/svg', t), at, kids);
  const shapes = g => g.map(([t, at, ...kids]) => sv(t, at, ...shapes(kids)));
  // name, weeks, what it does, picture, minutes: strength, size, work capacity, running and rucking, speed and power
  const CY = [
    [
      'Hypertrophy',
      7,
      'Build muscle, so the cycles after it have more to work with.',
      'inc',
      [45, 95, 25, 40, 15],
    ],
    [
      'Power',
      4,
      'Turn that muscle into explosiveness with jumps, cleans, throws and short sprints.',
      'push',
      [50, 30, 10, 60, 75],
    ],
    [
      'Strength',
      7,
      'Drive up the squat, bench and deadlift, then set new personal records.',
      'squat',
      [90, 40, 20, 60, 15],
    ],
    [
      'Endurance',
      11,
      "Build the aerobic engine. It's the longest cycle because shins and joints need time to adapt.",
      'run',
      [35, 20, 20, 130, 15],
    ],
    [
      'Speed & Peak',
      4,
      'Run fast, sharpen up, and set your best strength and speed numbers.',
      'sprint',
      [45, 20, 15, 75, 70],
    ],
    [
      'Work Capacity',
      6,
      'Work long and hard under load, recover fast, and go again.',
      'bag',
      [40, 20, 110, 55, 20],
    ],
    [
      'Run/Ruck',
      5,
      'Run faster and ruck farther under a heavier pack, while you hold your strength.',
      'ruck',
      [30, 15, 50, 150, 10],
    ],
  ];
  const Q = ['Strength', 'Size', 'Work capacity', 'Running, rucking', 'Speed, power'];
  let col = 2;
  $('weeks').replaceChildren(
    el('i', { title: 'Entry Week' }),
    ...CY.flatMap((c, i) => {
      const b = el(
        'button',
        { type: 'button', 'data-i': i },
        c[0],
        el('span', null, c[1] + ' weeks'),
      );
      b.style.gridColumn = `${col}/span ${c[1]}`;
      col += c[1] + 1;
      return [b, el('i', { title: i < 6 ? 'Transition Week' : 'Final Week' })];
    }),
  );
  $('mix').replaceChildren(
    ...Q.map(q => el('div', null, el('span', null, q), el('span', null, el('s')), el('span'))),
  );
  const pic = (k, at) =>
    sv('svg', { viewBox: P[k].v, 'aria-hidden': 'true', ...at }, shapes(P[k].g));
  const card = (p, t, s, rows) =>
    el(
      'li',
      null,
      el('div', { class: 'ch' }, el('div', null, el('h4', null, t), el('p', null, s)), pic(p)),
      el(
        'dl',
        { class: 'rows' },
        rows.map(([a, ...b]) => el('div', null, el('dt', null, a), el('dd', null, b))),
      ),
    );
  $('gc').replaceChildren(
    ...GC.map(([p, t, s, ...r]) =>
      card(
        p,
        t,
        s,
        r.map(x => x.split('|')),
      ),
    ),
  );
  const day = (p, t, s, bs) =>
    card(
      p,
      t,
      s,
      bs.map(([a, x, n]) => [
        a,
        n && el('i', null, n),
        ...x.map(([e, d]) => el('span', null, e, d && ' ', d && el('small', null, d))),
      ]),
    );
  const DAY = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  function week(i) {
    $('wkT').textContent = 'Week 1: ' + CY[i][0];
    $('wk').replaceChildren(...WK[i].map(([p, s, b], d) => day(p, DAY[d], s, b)));
    $('wk').scrollLeft = 0;
  }
  document.querySelectorAll('.arr').forEach(a => {
    const l = $(a.dataset.for),
      [p, n] = a.children,
      upd = () => {
        const m = l.scrollWidth - l.clientWidth;
        a.hidden = m < 4;
        p.disabled = l.scrollLeft < 4;
        n.disabled = l.scrollLeft > m - 4;
      };
    const go = d => {
      const w = l.children[0].offsetWidth + 12;
      l.scrollBy({
        left: d * w * Math.max(1, Math.floor((l.clientWidth + 13) / w)),
        behavior: 'smooth',
      });
    };
    p.onclick = () => go(-1);
    n.onclick = () => go(1);
    l.addEventListener('scroll', upd, { passive: true });
    addEventListener('resize', upd);
    new MutationObserver(upd).observe(l, { childList: true });
    setTimeout(upd);
  });
  // phones slide the cards by finger; this lets a mouse drag them too
  document.querySelectorAll('.sw').forEach(l => {
    let x = null,
      s,
      moved;
    l.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && !e.button) {
        x = e.clientX;
        s = l.scrollLeft;
        moved = false;
      }
    });
    addEventListener('pointermove', e => {
      if (x === null) return;
      const d = e.clientX - x;
      if (!moved && Math.abs(d) < 6) return;
      moved = true;
      l.style.scrollSnapType = 'none';
      l.style.userSelect = 'none';
      l.scrollLeft = s - d;
    });
    addEventListener('pointerup', () => {
      if (x === null) return;
      x = null;
      l.style.userSelect = '';
      if (moved) {
        const w = l.children[0].offsetWidth + 12;
        l.scrollTo({ left: Math.round(l.scrollLeft / w) * w, behavior: 'smooth' });
        setTimeout(() => (l.style.scrollSnapType = ''), 450);
      }
    });
    l.addEventListener(
      'click',
      e => {
        if (moved) {
          e.preventDefault();
          moved = false;
        }
      },
      true,
    );
    l.addEventListener('dragstart', e => e.preventDefault());
  });
  // minutes to whole percentages that always add up to 100
  const share = a => {
    const t = a.reduce((x, y) => x + y),
      e = a.map(v => (v * 100) / t),
      f = e.map(Math.floor);
    let n = 100 - f.reduce((x, y) => x + y);
    e.map((v, k) => [v - f[k], k])
      .sort((x, y) => y[0] - x[0])
      .slice(0, n)
      .forEach(x => f[x[1]]++);
    return f;
  };
  function cyc(i) {
    const c = CY[i],
      s = share(c[4]),
      m = Math.max(...s);
    document
      .querySelectorAll('#weeks button')
      .forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    $('cPic').replaceChildren(pic(c[3], { preserveAspectRatio: 'xMinYMax meet' }));
    $('cName').textContent = c[0] + ', ' + c[1] + ' weeks';
    $('cWhat').textContent = c[2];
    week(i);
    [...$('mix').children].forEach((r, k) => {
      r.className = s[k] === m ? 'top1' : '';
      r.querySelector('s').style.width = s[k] / 0.6 + '%';
      r.lastChild.textContent = s[k] + '%';
    });
  }
  $('weeks').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b) cyc(+b.dataset.i);
  });
  cyc(3);

  // the clock
  $('clock').replaceChildren(
    ...[
      ['0:00', '10:00', 'Warm-up', 'Easy movement and practice reps', 'warm'],
      ['10:00', '15:00', '800m run', 'For time', 'runOne'],
      ['15:00', '20:00', 'Hex bar deadlift', 'Most reps in one unbroken set', 'hex'],
      [
        '20:00',
        '25:00',
        'Carry medley',
        '100m kettlebell carry, 100m sandbag carry, 100m sprint',
        'carry',
      ],
      ['25:00', '30:00', 'Kettlebell push press', 'Most reps', 'kbp'],
      ['30:00', '35:00', 'Sandbag get-ups', 'Most reps, floor to standing', 'get'],
      ['35:00', '40:00', 'Pull-ups', 'Most reps in one unbroken set', 'pull'],
      ['40:00', '45:00', '800m run', 'For time, added to your first run', 'runTwo'],
    ].map(b =>
      el(
        'li',
        null,
        el('time', null, b[0] + ' to ' + b[1]),
        pic(b[4]),
        el('b', null, b[2]),
        el('span', { class: 'soft small' }, b[3]),
      ),
    ),
  );

  // scoring, from the Combine tables. t: time, lower is better. Bands run from 6 points to 1.
  const EV = [
    [
      'Two 800m runs, added',
      1,
      { M: [360, 396, 432, 468, 504, 540], F: [450, 480, 510, 540, 570, 600] },
      [300, 660],
      { M: 450, F: 530 },
    ],
    [
      'Hex bar deadlift',
      0,
      { M: [30, 25, 20, 16, 12, 8], F: [30, 25, 20, 16, 12, 8] },
      [0, 35],
      { M: 17, F: 17 },
      { M: '225 lb', F: '155 lb' },
    ],
    [
      'Carry medley',
      1,
      { M: [100, 130, 160, 190, 220, 250], F: [125, 160, 195, 230, 265, 300] },
      [80, 330],
      { M: 185, F: 225 },
    ],
    [
      'Kettlebell push press',
      0,
      { M: [28, 24, 20, 16, 12, 8], F: [28, 24, 20, 16, 12, 8] },
      [0, 32],
      { M: 14, F: 14 },
      { M: '2\u00a0×\u00a053\u00a0lb', F: '2\u00a0×\u00a035\u00a0lb' },
    ],
    [
      'Sandbag get-ups',
      0,
      { M: [28, 24, 20, 16, 12, 8], F: [28, 24, 20, 16, 12, 8] },
      [0, 32],
      { M: 11, F: 11 },
      { M: '60 lb', F: '40 lb' },
    ],
    [
      'Pull-ups',
      0,
      { M: [25, 21, 17, 12, 8, 3], F: [12, 10, 8, 5, 3, 1] },
      [0, 30],
      { M: 9, F: 3 },
    ],
  ];
  const ms = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  let br = 'M';
  // More points are always to the right, so a timed slider runs from slow to fast.
  const flip = (e, v) => (e[1] ? e[3][0] + e[3][1] - v : v);
  $('events').replaceChildren(
    ...EV.map((e, i) =>
      el(
        'div',
        { class: 'ev' },
        el('label', { for: 'ev' + i }),
        el('output', { for: 'ev' + i }),
        el('strong'),
        el('input', {
          type: 'range',
          id: 'ev' + i,
          min: e[3][0],
          max: e[3][1],
          step: e[1] ? 5 : 1,
          value: flip(e, e[4].M),
        }),
      ),
    ),
  );
  $('pips').replaceChildren(...EV.map(() => el('i')));
  function calc() {
    const pts = EV.map((e, i) => {
      const v = flip(e, +$('ev' + i).value),
        k = e[2][br].findIndex(x => (e[1] ? v < x : v >= x)),
        p = k < 0 ? 0 : 6 - k,
        r = $('ev' + i).parentNode;
      r.children[0].textContent = e[0] + (e[5] ? ', ' + e[5][br] : '');
      r.children[1].textContent = e[1] ? ms(v) : v + (v === 1 ? ' rep' : ' reps');
      r.children[2].textContent = p + ' pt';
      $('ev' + i).setAttribute('aria-valuetext', `${r.children[1].textContent}, ${p} points`);
      $('pips').children[i].style.height = (p / 6) * 100 + '%';
      return p;
    });
    $('tot').textContent = pts.reduce((a, b) => a + b, 0);
    const lo = Math.min(...pts),
      w = EV.filter((e, i) => pts[i] === lo).map(e =>
        e[0].replace('Two 800m runs, added', '800m runs'),
      );
    $('weak').textContent =
      lo === 6
        ? 'A perfect score. Hold it.'
        : w.length > 2
          ? `${w.length} events are tied for your lowest score.`
          : `Your score sheet points at ${w.map(x => x[0].toLowerCase() + x.slice(1)).join(' and ')}. That's where the next points are.`;
  }
  // [test, small line, men's three tiers, women's three tiers (left out when they are the same)]
  const T = [
    [
      'Bodyweight',
      ['Push-ups', 'in 2 minutes', ['40 to 50', '80 to 100', '120']],
      ['Sit-ups', 'in 2 minutes', ['50', '80 to 100', '120']],
      ['Strict pull-ups', '', ['6 to 10', '15 to 20', '24']],
      ['Plank', '', ['1:30', '2:30', '3:40']],
    ],
    [
      'Running and rucking',
      ['2-mile run', '', ['19:45', '13:25', '12:05'], ['25:23', '15:30', '14:00']],
      ['400m run', '', ['1:12', '1:01', '0:55'], ['1:20', '1:08', '1:01']],
      ['4-mile ruck', '', ['60:00', '52:00', 'Under 44:00']],
    ],
    [
      'Strength and power',
      ['10-minute snatch test', 'reps, 35 lb kettlebell', ['100', '125', '150']],
      ['Bench press', 'bodyweight', ['1.0', '1.35', '1.6'], ['0.6', '0.75', '0.9']],
      ['Back squat', 'bodyweight', ['1.25', '1.75', '2.0'], ['0.85', '1.15', '1.35']],
      ['Hex bar deadlift', 'bodyweight', ['1.5', '2.25', '2.5'], ['1.05', '1.6', '1.8']],
      ['Broad jump', 'height', ['1.25', '1.40', '1.50'], ['1.05', '1.20', '1.30']],
    ],
  ];
  function tiers() {
    $('tiers').replaceChildren(
      ...T.flatMap(([g, ...rows]) => [
        el('tr', { class: 'grp' }, el('th', { scope: 'colgroup', colspan: 4 }, g)),
        ...rows.map(([n, s, m, f]) =>
          el(
            'tr',
            null,
            el('th', { scope: 'row' }, n, s && el('small', null, s)),
            ((br === 'F' && f) || m).map(x =>
              el('td', null, x + (/^(body|hei)/.test(s) ? '\u00a0×' : '')),
            ),
          ),
        ),
      ]),
    );
    $('tierNote').textContent =
      br === 'M'
        ? 'Lifts are your one-rep max as a multiple of your bodyweight, and the broad jump is a multiple of your height. A 180 lb man reaches Proven with a 315 lb squat (1.75 × 180). The ruck is 45 lb, and never more than a third of your bodyweight.'
        : 'Lifts are your one-rep max as a multiple of your bodyweight, and the broad jump is a multiple of your height. A 140 lb woman reaches Proven with a 161 lb squat (1.15 × 140). The ruck is 35 lb, and never more than a third of your bodyweight.';
  }
  function setBr(b) {
    br = b;
    ['br', 'st'].forEach(k =>
      ['M', 'F'].forEach(x => $(k + x).setAttribute('aria-pressed', b === x)),
    );
    EV.forEach((e, i) => ($('ev' + i).value = flip(e, e[4][b])));
    calc();
    tiers();
  }
  ['M', 'F'].forEach(x => ($('st' + x).onclick = () => setBr(x)));
  $('brM').onclick = () => setBr('M');
  $('brF').onclick = () => setBr('F');
  $('events').addEventListener('input', calc);
  setBr('M');

  // the ridge: drawn to the size of the window, so the figures keep their shape
  function ridge() {
    const box = $('ridge'),
      W = box.clientWidth,
      H = box.clientHeight;
    if (!W || !H) return;
    const small = W < 700,
      s = small ? 1.05 : Math.min(1.75, H / 230);
    const line = (b, a, f, o) => {
      let d = `M0 ${H}`;
      for (let x = 0; x <= W + 12; x += 12)
        d += `L${x} ${(b + a * (Math.sin(x * f + o) + 0.45 * Math.sin(x * f * 2.3 + o * 2) + 0.2 * Math.sin(x * f * 5.1 + o))).toFixed(1)}`;
      return d + `L${W + 12} ${H}Z`;
    };
    const y = x =>
      H * 0.86 - (x / W) * H * 0.16 + 7 * Math.sin(x * 0.011 + 1) + 3 * Math.sin(x * 0.031);
    let g = `M0 ${H}`;
    for (let x = 0; x <= W + 8; x += 8) g += `L${x} ${y(x).toFixed(1)}`;
    const f =
      !small && W < 900
        ? [
            ['squat1', 0.09],
            ['hexUp', 0.28],
            ['runOne', 0.47],
            ['carry1', 0.65],
            ['pull1', 0.86],
          ]
        : small
          ? [
              ['hexUp', 0.16],
              ['runOne', 0.5],
              ['pull1', 0.84],
            ]
          : [
              ['squat1', 0.07],
              ['hexUp', 0.205],
              ['runOne', 0.36],
              ['carry1', 0.51],
              ['runTwo', 0.645],
              ['pull1', 0.79],
              ['kbp1', 0.93],
            ];
    box.replaceChildren(
      sv(
        'svg',
        { viewBox: `0 0 ${W} ${H}` },
        sv('circle', { cx: W * 0.72, cy: H * 0.4, r: Math.min(64, H * 0.17), fill: 'var(--sun)' }),
        sv('path', { d: line(H * 0.5, H * 0.07, 0.0062, 0.6), fill: 'var(--far-1)' }),
        sv('path', { d: line(H * 0.64, H * 0.055, 0.0085, 2.2), fill: 'var(--far-2)' }),
        f.map(([k, p]) => {
          const x = W * p;
          return sv(
            'g',
            {
              transform: `translate(${(x - 50 * s).toFixed(1)} ${(y(x) - 91 * s).toFixed(1)}) scale(${s})`,
            },
            shapes(P[k].g),
          );
        }),
        sv('path', { d: `${g}L${W + 8} ${H}Z`, fill: 'var(--card)' }),
      ),
    );
  }
  const ro = new ResizeObserver(ridge);
  ro.observe($('ridge'));
  ridge();

  /* ---------- getting the app ----------
   Android's Chrome and Edge hand over an install prompt, so the button installs in one tap. When there is none (iPhone, other
   browsers, or Chrome before it is ready) the button shows the steps. "../?app" opens the app and skips this page. */
  const standalone =
    matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (standalone) location.replace('../?app'); // a home screen icon that points here opens the app
  const UA = navigator.userAgent,
    ios =
      /iphone|ipad|ipod/i.test(UA) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
    android = /android/i.test(UA),
    safari = ios && /safari/i.test(UA) && !/crios|fxios|edgios/i.test(UA),
    chrome = /chrome\/\d/i.test(UA) && !/samsungbrowser|opr\/|edga\/|; wv\)/i.test(UA);
  let prompt = null;
  addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    prompt = e;
  });
  addEventListener('appinstalled', () =>
    how('Installed', 'Open FMF Program from your home screen.', []),
  );
  function how(t, p, l) {
    $('howT').textContent = t;
    $('howP').textContent = p;
    $('howL').replaceChildren(
      ...l.map(x => Object.assign(document.createElement('li'), { textContent: x })),
    );
    if (!$('how').open) $('how').showModal();
  }
  async function get() {
    if (prompt) {
      const e = prompt;
      prompt = null;
      e.prompt();
      // start saving the app's files now, so its first open works even with a weak signal
      try {
        if ((await e.userChoice).outcome === 'accepted' && navigator.serviceWorker)
          await navigator.serviceWorker.register('../sw.js');
      } catch (x) {}
      return;
    }
    if (ios)
      how(
        'Put it on your iPhone or iPad',
        'The home screen app keeps its own log, so add it before your first workout.',
        [
          ...(safari ? [] : ['Open this page in Safari first.']),
          'Tap Share.',
          'Scroll down and tap Add to Home Screen, then Add.',
          'Open FMF Program from your home screen.',
        ],
      );
    else if (android)
      how('Put it on your phone', 'It opens full screen, like any other app.', [
        ...(chrome ? [] : ['Open this page in Chrome first.']),
        'Tap the ⋮ menu in Chrome.',
        'Tap Install app or Add to Home screen.',
        'Open FMF Program from your home screen.',
      ]);
    else
      how(
        'Best on your phone',
        'Open this page on your phone and tap Get the app. You can also use it right here on your computer.',
        [],
      );
  }
  document.querySelectorAll('[data-get]').forEach(b => b.addEventListener('click', get));
  $('howX').addEventListener('click', () => $('how').close());
}
