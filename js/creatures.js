/* =========================================================
   ORIGINAL 8-BIT PIXEL CREATURES — DECORATIVE WALLPAPER
   All 12 lively creatures with blinking eyes, 8 sparkles,
   and 8 subtle rising pixel dust particles.
   ========================================================= */

(function () {
  const SPRITES = {
    wingedStar: {
      w: 11, h: 9,
      colors: { Y: '#FFD447', O: '#F59E0B', W: '#F5F7FA', C: '#55C7F2', D: '#0B1422' },
      rows: [
        'WW.......WW',
        'WCC.YYY.CCW',
        '.CCYYYYYCC.',
        '..YYDYYDY..',
        '..YYYYYYY..',
        '..OYYYYYO..',
        '...YOOOY...',
        '...Y...Y...',
        '..Y.....Y..',
      ],
      eyes: [[4, 3], [7, 3]],
    },
    cyclops: {
      w: 9, h: 10,
      colors: { O: '#FF9A5A', P: '#F58B9B', W: '#F5F7FA', D: '#0B1422' },
      rows: [
        '..O...O..',
        '...OOO...',
        '..OOOOO..',
        '.OOWWWOO.',
        '.OOWDWOO.',
        '.OOOOOOO.',
        'POOOOOOOP',
        '.OO.O.OO.',
        '.O..O..O.',
        'O.......O',
      ],
      eyes: [[4, 4]],
    },
    jellyPink: {
      w: 9, h: 10,
      colors: { P: '#F58B9B', L: '#FFC0CB', D: '#0B1422', V: '#8B78E6' },
      rows: [
        '..PPPPP..',
        '.PLLLLLP.',
        'PPLPPPPPP',
        'PPDPPPDPP',
        'PPPPPPPPP',
        '.PVPVPVP.',
        'P.P.P.P.P',
        'P..P.P..P',
        '.P..P..P.',
        '....P....',
      ],
      eyes: [[2, 3], [6, 3]],
    },
    jellyCyan: {
      w: 9, h: 10,
      colors: { C: '#55C7F2', L: '#A6E6FF', B: '#1D6B8C', D: '#0B1422' },
      rows: [
        '..CCCCC..',
        '.CLLLLLC.',
        'CCLCCCCCC',
        'CCDCCCDCC',
        'CCCCCCCCC',
        '.CBCBCBC.',
        'C.C.C.C.C',
        'C..C.C..C',
        '.C..C..C.',
        'C...C...C',
      ],
      eyes: [[2, 3], [6, 3]],
    },
    hornPurple: {
      w: 11, h: 9,
      colors: { V: '#8B78E6', L: '#BEB2FF', C: '#55C7F2', D: '#0B1422', P: '#F58B9B' },
      rows: [
        'L..V...V..L',
        '.VVVVVVVVV.',
        '.VLVDVVDVL.',
        'VVVVVVVVVVV',
        'VVVPPPPPVVV',
        'V.VVVVVVV.V',
        '...V...V...',
        '..VV...VV..',
        '.C.......C.',
      ],
      eyes: [[4, 2], [7, 2]],
    },
    limeBug: {
      w: 11, h: 8,
      colors: { G: '#52E0A8', L: '#9CF5D1', D: '#0B1422' },
      rows: [
        '..G.....G..',
        '...G...G...',
        '..GGGGGGG..',
        '.GGDGGGDGG.',
        'GGLGGGGGLGG',
        'G.GGGGGGG.G',
        'G.G.....G.G',
        '...GG.GG...',
      ],
      eyes: [[3, 3], [7, 3]],
    },
    cyanCrab: {
      w: 11, h: 8,
      colors: { C: '#55C7F2', L: '#A6E6FF', D: '#0B1422', Y: '#FFD447' },
      rows: [
        '..C.....C..',
        '...C...C...',
        '..CCCCCCC..',
        '.CCDCCCDCC.',
        'CCCCCCCCCCC',
        'C.CCLYLCC.C',
        'C.C.....C.C',
        '...CC.CC...',
      ],
      eyes: [[3, 3], [7, 3]],
    },
    pinkHopper: {
      w: 11, h: 8,
      colors: { P: '#F58B9B', L: '#FFD1DA', Y: '#FFD447', D: '#0B1422' },
      rows: [
        '.P.......P.',
        '..PP...PP..',
        '..PPPPPPP..',
        '.PPDPLPDPP.',
        'PPPPPPPPPPP',
        'P.PPPYPPP.P',
        '..P..P..P..',
        '.P.......P.',
      ],
      eyes: [[3, 3], [7, 3]],
    },
    blueWing: {
      w: 11, h: 7,
      colors: { C: '#55C7F2', W: '#E3F6FF', V: '#8B78E6', D: '#0B1422' },
      rows: [
        'WW..CCC..WW',
        '.WWCCDCCWW.',
        '..CCCDCCC..',
        '..CVVVVVC..',
        '...C...C...',
        '..C.....C..',
        '.C.......C.',
      ],
      eyes: [[5, 1]],
    },
  };

  function buildSpriteSVG(name, size) {
    const sp = SPRITES[name];
    if (!sp) return '';
    const rects = [];
    const eyeSet = new Set(sp.eyes.map(([x, y]) => `${x},${y}`));

    for (let y = 0; y < sp.h; y++) {
      const row = sp.rows[y];
      for (let x = 0; x < sp.w; x++) {
        const ch = row[x];
        if (ch === '.' || !sp.colors[ch]) continue;
        const isEye = eyeSet.has(`${x},${y}`);
        const cls = isEye ? ' class="creature-eye"' : '';
        rects.push(`<rect x="${x}" y="${y}" width="1" height="1" fill="${sp.colors[ch]}"${cls}/>`);
      }
    }

    const width = size;
    const height = Math.round(size * (sp.h / sp.w));
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${sp.w} ${sp.h}" width="${width}" height="${height}" shape-rendering="crispEdges" aria-hidden="true">${rects.join('')}</svg>`;
  }

  window.buildPixelSprite = buildSpriteSVG;

  const PLACEMENTS = [
    { sprite: 'wingedStar', left: '1.6%', top: '14%', size: 48, opacity: 0.72, dur: 3.4, delay: 0.0, anim: 'anim-hop', cls: 'hide-sm' },
    { sprite: 'cyclops',    left: '0.8%', top: '31%', size: 54, opacity: 0.62, dur: 5.8, delay: 0.6, anim: 'anim-drift', cls: 'hide-md' },
    { sprite: 'jellyPink',  left: '2.8%', top: '48%', size: 46, opacity: 0.58, dur: 4.2, delay: 1.1, anim: 'anim-float-alt', cls: 'hide-sm' },
    { sprite: 'jellyCyan',  left: '0.2%', top: '65%', size: 46, opacity: 0.52, dur: 6.4, delay: 0.3, anim: 'anim-drift-alt', cls: 'hide-sm' },
    { sprite: 'limeBug',    left: '1.8%', top: '81%', size: 52, opacity: 0.66, dur: 4.8, delay: 1.6, anim: 'anim-float', cls: 'hide-md' },
    { sprite: 'cyanCrab',   left: '6.8%', top: '90%', size: 38, opacity: 0.48, dur: 3.9, delay: 0.9, anim: 'anim-drift', cls: 'hide-sm' },

    { sprite: 'blueWing',   right: '2.0%', top: '13%', size: 50, opacity: 0.64, dur: 4.5, delay: 0.4, anim: 'anim-drift-alt', cls: 'hide-sm' },
    { sprite: 'cyclops',    right: '0.2%', top: '28%', size: 54, opacity: 0.58, dur: 6.2, delay: 1.2, anim: 'anim-float-alt', cls: 'hide-md' },
    { sprite: 'hornPurple', right: '1.8%', top: '44%', size: 58, opacity: 0.68, dur: 3.8, delay: 0.7, anim: 'anim-hop', cls: 'hide-sm' },
    { sprite: 'wingedStar', right: '1.2%', top: '62%', size: 42, opacity: 0.54, dur: 5.4, delay: 1.8, anim: 'anim-float', cls: 'hide-sm' },
    { sprite: 'pinkHopper', right: '2.4%', top: '79%', size: 54, opacity: 0.66, dur: 4.1, delay: 1.0, anim: 'anim-drift-alt', cls: 'hide-md' },
    { sprite: 'jellyCyan',  right: '0.6%', top: '90%', size: 42, opacity: 0.50, dur: 6.8, delay: 0.2, anim: 'anim-float-alt', cls: 'hide-sm' },
  ];

  const SPARKLES = [
    { left: '6%',   top: '22%', color: '#F58B9B', kind: 'heart',   size: 12, delay: 0.2 },
    { left: '5.5%', top: '41%', color: '#FFD447', kind: 'plus',    size: 11, delay: 1.1 },
    { left: '4%',   top: '75%', color: '#55C7F2', kind: 'diamond', size: 10, delay: 2.0 },
    { right: '6.5%', top: '19%', color: '#FFD447', kind: 'plus',    size: 11, delay: 0.7 },
    { right: '5.2%', top: '56%', color: '#F58B9B', kind: 'heart',   size: 12, delay: 1.6 },
    { right: '7%',   top: '72%', color: '#8B78E6', kind: 'diamond', size: 10, delay: 2.4 },
    { left: '1.8%',  top: '58%', color: '#52E0A8', kind: 'dot',     size: 6,  delay: 0.9 },
    { right: '1.8%', top: '36%', color: '#55C7F2', kind: 'dot',     size: 6,  delay: 1.8 },
  ];

  function buildSparkleSVG(kind, color, size) {
    if (kind === 'heart') {
      return `<svg viewBox="0 0 5 5" width="${size}" height="${size}" shape-rendering="crispEdges"><rect x="1" y="0" width="1" height="1" fill="${color}"/><rect x="3" y="0" width="1" height="1" fill="${color}"/><rect x="0" y="1" width="5" height="1" fill="${color}"/><rect x="1" y="2" width="3" height="1" fill="${color}"/><rect x="2" y="3" width="1" height="1" fill="${color}"/></svg>`;
    }
    if (kind === 'plus') {
      return `<svg viewBox="0 0 3 3" width="${size}" height="${size}" shape-rendering="crispEdges"><rect x="1" y="0" width="1" height="3" fill="${color}"/><rect x="0" y="1" width="3" height="1" fill="${color}"/></svg>`;
    }
    if (kind === 'diamond') {
      return `<svg viewBox="0 0 3 3" width="${size}" height="${size}" shape-rendering="crispEdges"><rect x="1" y="0" width="1" height="1" fill="${color}"/><rect x="0" y="1" width="3" height="1" fill="${color}"/><rect x="1" y="2" width="1" height="1" fill="${color}"/></svg>`;
    }
    return `<svg viewBox="0 0 2 2" width="${size}" height="${size}" shape-rendering="crispEdges"><rect x="0" y="0" width="2" height="2" fill="${color}"/></svg>`;
  }

  function renderWallpaper() {
    const container = document.getElementById('creature-wallpaper');
    if (!container) return;

    const parts = [];
    PLACEMENTS.forEach((p, idx) => {
      const style = [
        p.left !== undefined ? `left:${p.left}` : '',
        p.right !== undefined ? `right:${p.right}` : '',
        `top:${p.top}`,
        `opacity:${p.opacity}`,
        `--float-dur:${p.dur}s`,
        `--float-delay:${p.delay}s`,
        `--blink-dur:${4.4 + (idx % 4) * 0.8}s`,
        `--blink-delay:${(idx * 0.6) % 3.2}s`,
      ].filter(Boolean).join(';');
      parts.push(`<div class="pixel-creature ${p.anim} ${p.cls}" style="${style}">${buildSpriteSVG(p.sprite, p.size)}</div>`);
    });

    SPARKLES.forEach((s, idx) => {
      const style = [
        s.left !== undefined ? `left:${s.left}` : '',
        s.right !== undefined ? `right:${s.right}` : '',
        `top:${s.top}`,
        `--spark-dur:${3.2 + (idx % 3) * 0.8}s`,
        `--spark-delay:${s.delay}s`,
      ].filter(Boolean).join(';');
      parts.push(`<div class="pixel-sparkle hide-sm" style="${style}">${buildSparkleSVG(s.kind, s.color, s.size)}</div>`);
    });

    const dustColors = ['#55C7F2', '#8B78E6', '#F58B9B', '#FFD447', '#52E0A8'];
    for (let i = 0; i < 8; i++) {
      const onLeft = i % 2 === 0;
      const edgePct = 1.5 + (i * 2.4) % 9;
      const topPct = 16 + (i * 19) % 76;
      const size = i % 2 === 0 ? 4 : 3;
      const dur = 12 + (i % 4) * 3;
      const delay = (i * 1.4) % 8;
      const dx = (onLeft ? 1 : -1) * (8 + (i % 3) * 5);
      const style = `${onLeft ? 'left' : 'right'}:${edgePct.toFixed(1)}%;top:${topPct}%;width:${size}px;height:${size}px;background:${dustColors[i % dustColors.length]};--dust-dur:${dur}s;--dust-delay:${delay.toFixed(1)}s;--dust-dx:${dx}px;--dust-op:${0.22 + (i % 2) * 0.1};`;
      parts.push(`<div class="pixel-dust hide-sm" style="${style}"></div>`);
    }

    container.innerHTML = parts.join('');
  }

  window.renderCreatureWallpaper = renderWallpaper;
})();
