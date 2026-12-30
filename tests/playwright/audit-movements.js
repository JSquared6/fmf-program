require('./notip');
// Lists what every movement in the program logs, and which blocks get a timer, so a person can review them.
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/');
  await p.waitForTimeout(2500);
  const r = await p.evaluate(() => {
    const items = new Map(),
      blocks = new Map();
    const addEx = (ex, where) => {
      const k = logKind(ex);
      const key = `${ex.name} | ${ex.reps || ''} | ${(ex.load || '').slice(0, 50)}`;
      if (!items.has(key)) items.set(key, { kind: k, where, n: 0 });
      items.get(key).n++;
    };
    for (const id of Object.keys(SESS)) {
      const s = SESS[id];
      s.day.blocks.forEach(bk => {
        if (bk.type === 'exercise')
          addEx(
            {
              name: bk.title.replace(/\s*\((Strength Ladder|Clock Sets|Combine Sets)[^)]*\)$/, ''),
              reps: bk.reps,
              load: bk.load,
            },
            id,
          );
        (bk.exercises || []).forEach(ex => addEx(ex, id));
        (bk.lines || []).forEach(l => {
          const parts = l.split(' · '),
            name = parts[0].replace(/^\d+\.\s*/, '');
          if (parts.length > 1 && TY.exmap[name] != null)
            addEx({ name, reps: parts[1], load: parts.slice(2).join(' · ') }, id);
        });
        const t = blockTimer(bk);
        const key = `${bk.type}: ${bk.title}${bk.rounds ? ' · ' + bk.rounds : ''}${bk.rest ? ' · rest ' + bk.rest : ''}${bk.distance_or_time ? ' · ' + bk.distance_or_time : ''}`;
        if (t) {
          if (!blocks.has(key)) blocks.set(key, { t: cfgSummary(t), n: 0 });
          blocks.get(key).n++;
        }
      });
    }
    const lib = [];
    ['gut', 'hotel', 'wod'].forEach(k =>
      LIBS[k].data().groups.forEach(g =>
        g.items.forEach(it => {
          const d = document.createElement('div');
          d.innerHTML = libTimers(it, k);
          lib.push(
            `${k} · ${it.title}: ` +
              [...d.querySelectorAll('.blk-timer')]
                .map(
                  x =>
                    x.querySelector('span:not(.muted)')?.textContent +
                    ' → ' +
                    x.querySelector('.muted').textContent,
                )
                .join(' || '),
          );
        }),
      ),
    );
    return {
      items: [...items].map(([k, v]) => [v.kind, k, v.n]),
      blocks: [...blocks].map(([k, v]) => [k, v.t, v.n]),
      lib,
    };
  });
  const byKind = {};
  r.items.forEach(([k, name, n]) => (byKind[k] = byKind[k] || []).push(`${n}× ${name}`));
  let out = '# Movement Logging Audit\n\n';
  for (const k of ['t', 'wt', 'w', 'done', 'r', 'wr'])
    out +=
      `## ${{ t: 'Time only', wt: 'Weight + time', w: 'Weight only', done: 'Check off only', r: 'Reps only', wr: 'Weight + reps' }[k]} (${(byKind[k] || []).length})\n` +
      (byKind[k] || [])
        .sort()
        .map(x => '- ' + x)
        .join('\n') +
      '\n\n';
  out +=
    `# Session Blocks With a Timer (${r.blocks.length})\n` +
    r.blocks
      .sort()
      .map(([k, t, n]) => `- ${n}× ${k} → ${t}`)
      .join('\n') +
    '\n\n';
  out += `# Library Timers (${r.lib.length})\n` + r.lib.map(x => '- ' + x).join('\n') + '\n';
  fs.writeFileSync(process.argv[2] || 'movement-audit.md', out);
  console.log(
    Object.fromEntries(Object.entries(byKind).map(([k, v]) => [k, v.length])),
    'timed blocks:',
    r.blocks.length,
    'errors:',
    errs.length ? errs : 'none',
  );
  await b.close();
})();
