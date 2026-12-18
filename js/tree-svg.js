/* =========================================================
   REUSABLE CS MISSION DEPENDENCY TREE SVG RENDERER
   Clean layered tree layout with neon node borders & animated edges.
   ========================================================= */

(function () {
  const LEVEL_COLORS = ['#8B78E6', '#55C7F2', '#FFD447', '#F58B9B', '#52E0A8'];

  const STATUS_STYLES = {
    default:      { stroke: null,      fill: '#0E1F33', glow: false, text: '#F5F7FA', tag: null },
    active:       { stroke: '#55C7F2', fill: '#12314A', glow: true,  text: '#F5F7FA', tag: 'ACTIVE' },
    child:        { stroke: '#FFD447', fill: '#2B2814', glow: true,  text: '#FFD447', tag: 'CHILD' },
    returning:    { stroke: '#C5A6FF', fill: '#261D45', glow: true,  text: '#EAE2FF', tag: 'RETURN' },
    completed:    { stroke: '#8B78E6', fill: '#1D1D3B', glow: false, text: '#E5DEFF', tag: 'SOLVED' },
    selected:     { stroke: '#52E0A8', fill: '#10332C', glow: true,  text: '#52E0A8', tag: 'PICKED' },
    unlocked:     { stroke: '#55C7F2', fill: '#103952', glow: true,  text: '#A6E6FF', tag: 'NEW!' },
    best:         { stroke: '#FFD447', fill: '#312910', glow: true,  text: '#FFD447', tag: 'BEST' },
    available:    { stroke: '#55C7F2', fill: '#102C42', glow: false, text: '#55C7F2', tag: 'OPEN' },
    unaffordable: { stroke: '#F58B9B', fill: '#301824', glow: false, text: '#F58B9B', tag: 'NO E' },
    locked:       { stroke: '#3C566E', fill: '#0C1726', glow: false, text: '#7F98B0', tag: 'LOCK' },
  };

  function layoutTree(root, children) {
    // Tidy subtree-width leaf allocation so sibling nodes never overlap
    const positions = new Map();
    const depths = new Map();
    let leafCursor = 0;

    function dfs(node, depth) {
      depths.set(node, depth);
      const kids = children.get(node) || [];
      if (kids.length === 0) {
        positions.set(node, { gx: leafCursor, gy: depth });
        leafCursor += 1;
        return;
      }
      let sumX = 0;
      for (const c of kids) {
        dfs(c, depth + 1);
        sumX += positions.get(c).gx;
      }
      positions.set(node, { gx: sumX / kids.length, gy: depth });
    }

    dfs(root, 0);
    return { positions, depths, leafCount: Math.max(leafCursor, 1) };
  }

  function renderMissionTreeSVG(missions, options) {
    const opts = options || {};
    const { root, children, data } = window.GMO_ALGO.validateTree(missions, opts.budget ?? 100);
    const { positions, depths, leafCount } = layoutTree(root, children);

    const nodeW = opts.compact ? 110 : 122;
    const nodeH = opts.compact ? 50 : 56;
    const colGap = opts.compact ? 126 : 138;
    const rowGap = opts.compact ? 82 : 90;
    const padX = 28;
    const padY = 26;

    let maxDepth = 0;
    for (const d of depths.values()) {
      if (d > maxDepth) maxDepth = d;
    }

    const width = Math.max(380, leafCount * colGap + padX * 2);
    const height = (maxDepth + 1) * rowGap + padY * 1.4;

    // Normalize horizontal centering if tree is narrower than min width
    const rawSpan = (leafCount - 1) * colGap + nodeW;
    const offsetX = (width - rawSpan) / 2;

    const coords = new Map();
    for (const [id, p] of positions.entries()) {
      coords.set(id, {
        x: offsetX + p.gx * colGap,
        y: padY + p.gy * rowGap,
      });
    }

    const statusMap = opts.statusMap || {};
    const showRatios = Boolean(opts.showRatios);
    const animatedEdges = opts.animatedEdges !== false;

    const edgesSvg = [];
    for (const [parentId, kids] of children.entries()) {
      const pPos = coords.get(parentId);
      const px = pPos.x + nodeW / 2;
      const py = pPos.y + nodeH;
      for (const childId of kids) {
        const cPos = coords.get(childId);
        const cx = cPos.x + nodeW / 2;
        const cy = cPos.y;
        const midY = (py + cy) / 2;

        const cStatus = statusMap[childId] || 'default';
        const pStatus = statusMap[parentId] || 'default';
        let stroke = 'rgba(85, 199, 242, 0.42)';
        let strokeWidth = 2;
        let edgeClass = '';

        if (cStatus === 'selected' && pStatus === 'selected') {
          stroke = '#52E0A8';
          strokeWidth = 2.6;
        } else if (cStatus === 'returning') {
          stroke = '#C5A6FF';
          strokeWidth = 2.8;
        } else if (cStatus === 'unlocked') {
          stroke = '#55C7F2';
          strokeWidth = 2.6;
        } else if (cStatus === 'child' || (pStatus === 'active' && cStatus === 'completed')) {
          stroke = '#FFD447';
          strokeWidth = 2.6;
          if (animatedEdges) edgeClass = ' class="tree-edge-animated"';
        } else if (cStatus === 'locked') {
          stroke = 'rgba(127, 152, 176, 0.28)';
          strokeWidth = 1.6;
        } else if (animatedEdges) {
          edgeClass = ' class="tree-edge-animated"';
        }

        const pathD = `M ${px} ${py} L ${px} ${midY} L ${cx} ${midY} L ${cx} ${cy}`;
        edgesSvg.push(`<path d="${pathD}" fill="none" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linecap="round"${edgeClass}/>`);
      }
    }

    const nodesSvg = [];

    for (const [id, pos] of coords.entries()) {
      const m = data.get(id);
      const depth = depths.get(id);
      const stKey = statusMap[id] || 'default';
      const st = STATUS_STYLES[stKey] || STATUS_STYLES.default;
      const stroke = st.stroke || LEVEL_COLORS[depth % LEVEL_COLORS.length];
      const isRoot = id === root;
      const titleText = isRoot ? `M${id} (Root)` : `M${id}`;
      const subText = showRatios
        ? `⚡${m.energy}  🏆${m.reward} · ${(m.reward / m.energy).toFixed(1)}`
        : `⚡${m.energy}   🏆${m.reward}`;

      const ratioVal = (m.reward / m.energy).toFixed(2);
      const pLabel = m.parent === null ? 'None (Root)' : `M${m.parent}`;
      const tooltip = `Mission M${id} | Parent: ${pLabel} | ⚡ Energy: ${m.energy} | 🏆 Reward: ${m.reward} | Ratio: ${ratioVal}`;

      // Outer <g> holds position ONLY (never touched by CSS transform).
      // Inner <g> handles pure in-place hover scale/border highlight around node center.
      nodesSvg.push(
        `<g class="mission-node-pos" data-node-id="${id}" transform="translate(${pos.x}, ${pos.y})">` +
          `<title>${tooltip}</title>` +
          `<g class="mission-node-inner">` +
            `<rect class="node-rect" x="0" y="0" width="${nodeW}" height="${nodeH}" rx="10" fill="${st.fill}" stroke="${stroke}" stroke-width="${st.glow ? 2.6 : 1.7}"/>` +
            `<text x="${nodeW / 2}" y="${opts.compact ? 20 : 23}" text-anchor="middle" fill="${st.text}" font-family="'JetBrains Mono', monospace" font-size="${opts.compact ? 11.5 : 12.5}" font-weight="700">${titleText}</text>` +
            `<text x="${nodeW / 2}" y="${opts.compact ? 38 : 42}" text-anchor="middle" fill="#D2E0EE" font-family="'JetBrains Mono', monospace" font-size="${opts.compact ? 9.4 : 10.2}">${subText}</text>` +
            (st.tag
              ? `<rect x="${nodeW - 46}" y="-9" width="48" height="15" rx="5" fill="${stroke}"/><text x="${nodeW - 22}" y="2" text-anchor="middle" fill="#0B1422" font-family="'JetBrains Mono', monospace" font-size="8.2" font-weight="700">${st.tag}</text>`
              : '') +
          `</g>` +
        `</g>`
      );
    }

    return `<svg viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Mission dependency tree visualization">${edgesSvg.join('')}${nodesSvg.join('')}</svg>`;
  }

  // Build reusable mission editor table HTML inside a container
  function buildMissionEditor(container, state, onChange) {
    function render() {
      const ids = state.missions.map((m) => m.id);
      const rows = state.missions.map((m, idx) => {
        const parentOptions = [`<option value=""${m.parent === null ? ' selected' : ''}>None (Root)</option>`]
          .concat(
            ids
              .filter((pid) => pid !== m.id)
              .map((pid) => `<option value="${pid}"${m.parent === pid ? ' selected' : ''}>M${pid}</option>`)
          )
          .join('');

        return `
          <tr data-idx="${idx}">
            <td><input type="number" step="1" class="ed-id" value="${m.id}" aria-label="Mission ID"/></td>
            <td><select class="ed-parent" aria-label="Parent Mission">${parentOptions}</select></td>
            <td><input type="number" min="1" step="1" class="ed-energy" value="${m.energy}" aria-label="Energy Cost"/></td>
            <td><input type="number" min="0" step="1" class="ed-reward" value="${m.reward}" aria-label="Reward"/></td>
            <td><button type="button" class="btn btn-ghost btn-sm ed-remove" title="Remove mission" ${state.missions.length <= 1 ? 'disabled' : ''}>✕</button></td>
          </tr>`;
      }).join('');

      container.innerHTML = `
        <div class="editor-bar">
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
            <label class="speed-control">Preset:
              <select class="input-ctrl ed-preset">
                <option value="main"${state.preset === 'main' ? ' selected' : ''}>Main Example (6 nodes)</option>
                <option value="trap"${state.preset === 'trap' ? ' selected' : ''}>Greedy Trap (4 nodes)</option>
                <option value="campaign"${state.preset === 'campaign' ? ' selected' : ''}>8-Node Example</option>
                <option value="custom"${state.preset === 'custom' ? ' selected' : ''}>Custom</option>
              </select>
            </label>
            <label class="speed-control">Budget:
              <input type="number" min="0" max="40" step="1" class="input-ctrl ed-budget" style="width:70px;" value="${state.budget}"/>
            </label>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-ghost btn-sm ed-add">+ Add Mission</button>
            <button type="button" class="btn btn-cyan btn-sm ed-apply">Apply &amp; Run</button>
          </div>
        </div>
        <div class="data-table-wrap">
          <table class="mission-editor-table">
            <thead><tr><th>ID</th><th>Parent</th><th>⚡ Energy</th><th>🏆 Reward</th><th></th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
        <div class="editor-error" role="alert"></div>
      `;

      const errBox = container.querySelector('.editor-error');

      container.querySelector('.ed-preset').addEventListener('change', (e) => {
        const key = e.target.value;
        if (window.GMO_ALGO.PRESETS[key]) {
          state.preset = key;
          state.missions = window.GMO_ALGO.cloneMissions(window.GMO_ALGO.PRESETS[key].missions);
          state.budget = window.GMO_ALGO.PRESETS[key].budget;
          render();
          onChange(state);
        }
      });

      container.querySelector('.ed-add').addEventListener('click', () => {
        const maxId = state.missions.reduce((mx, m) => Math.max(mx, Number(m.id) || 0), 0);
        const defaultParent = state.missions.length ? state.missions[0].id : null;
        state.missions.push({ id: maxId + 1, parent: defaultParent, energy: 2, reward: 10 });
        state.preset = 'custom';
        render();
      });

      container.querySelectorAll('.ed-remove').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          const idx = Number(e.target.closest('tr').dataset.idx);
          const removedId = state.missions[idx].id;
          state.missions.splice(idx, 1);
          // Re-parent orphan children safely to root or null for user editing
          const fallback = state.missions[0] ? state.missions[0].id : null;
          state.missions.forEach((m) => {
            if (m.parent === removedId) m.parent = m.id === fallback ? null : fallback;
          });
          state.preset = 'custom';
          render();
        });
      });

      function readDraft() {
        const draftMissions = Array.from(container.querySelectorAll('tbody tr')).map((tr) => {
          const id = Number(tr.querySelector('.ed-id').value);
          const pVal = tr.querySelector('.ed-parent').value;
          const parent = pVal === '' ? null : Number(pVal);
          const energy = Number(tr.querySelector('.ed-energy').value);
          const reward = Number(tr.querySelector('.ed-reward').value);
          return { id, parent, energy, reward };
        });
        const draftBudget = Number(container.querySelector('.ed-budget').value);
        return { draftMissions, draftBudget };
      }

      container.querySelector('.ed-apply').addEventListener('click', () => {
        const { draftMissions, draftBudget } = readDraft();
        try {
          window.GMO_ALGO.validateTree(draftMissions, draftBudget);
          errBox.textContent = '';
          errBox.classList.remove('visible');
          state.missions = draftMissions;
          state.budget = draftBudget;
          state.preset = 'custom';
          onChange(state);
        } catch (err) {
          errBox.textContent = `Validation error: ${err.message}`;
          errBox.classList.add('visible');
        }
      });

      container.querySelector('.ed-budget').addEventListener('change', () => {
        const { draftMissions, draftBudget } = readDraft();
        try {
          window.GMO_ALGO.validateTree(draftMissions, draftBudget);
          errBox.classList.remove('visible');
          state.budget = draftBudget;
          onChange(state);
        } catch (err) {
          errBox.textContent = `Validation error: ${err.message}`;
          errBox.classList.add('visible');
        }
      });
    }

    render();
    return { refresh: render };
  }

  window.GMO_TREE = {
    renderMissionTreeSVG,
    buildMissionEditor,
  };
})();
