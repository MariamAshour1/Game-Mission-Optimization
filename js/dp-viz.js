/* =========================================================
   UPGRADED 3-PANEL DYNAMIC PROGRAMMING (TREE KNAPSACK) VISUALIZER
   LEFT: Mission tree & call stack
   CENTER: Interactive tabular DP matrix + child_dp + merge bridge + before/after
   RIGHT: Operation math, skip-vs-include comparison, calculation details & live log
   BOTTOM: Synchronized sticky playback controls & progress bar
   ========================================================= */

(function () {
  function initDPVisualizer() {
    const rootEl = document.getElementById('dp-viz-root');
    if (!rootEl) return;

    const state = {
      preset: 'main',
      missions: window.GMO_ALGO.cloneMissions(window.GMO_ALGO.PRESETS.main.missions),
      budget: window.GMO_ALGO.PRESETS.main.budget,
      trace: null,
      stepIdx: 0,
      inspectedEnergy: null,
      playing: false,
      timer: null,
      speedMs: 1800,
    };

    const editorContainer = document.getElementById('dp-editor');
    const prevBtn = document.getElementById('dp-prev');
    const nextBtn = document.getElementById('dp-next');
    const playBtn = document.getElementById('dp-play');
    const resetBtn = document.getElementById('dp-reset');
    const speedSel = document.getElementById('dp-speed');
    const slider = document.getElementById('dp-slider');
    const counter = document.getElementById('dp-counter');
    const stackBox = document.getElementById('dp-stack');
    const treeBox = document.getElementById('dp-tree');
    const dpTableTitle = document.getElementById('dp-table-title');
    const dpTableBox = document.getElementById('dp-table');
    const mergeBridgeBox = document.getElementById('dp-merge-bridge');
    const childPanel = document.getElementById('dp-child-panel');
    const childTitle = document.getElementById('dp-child-title');
    const childTableBox = document.getElementById('dp-child-table');
    const beforePanel = document.getElementById('dp-before-panel');
    const beforeTableBox = document.getElementById('dp-before-table');
    const inspectorBox = document.getElementById('dp-cell-inspector');
    const explainBox = document.getElementById('dp-explain');
    const calcDetailBox = document.getElementById('dp-calc-detail');
    const quickBtns = document.querySelectorAll('[data-dp-preset]');

    function stopPlayback() {
      state.playing = false;
      if (state.timer) {
        clearTimeout(state.timer);
        state.timer = null;
      }
      playBtn.innerHTML = '▶ Play';
    }

    function scheduleNextTick() {
      if (state.timer) {
        clearTimeout(state.timer);
        state.timer = null;
      }
      if (!state.playing) return;
      state.timer = setTimeout(() => {
        if (!state.playing) return;
        if (state.stepIdx < state.trace.steps.length - 1) {
          state.stepIdx += 1;
          state.inspectedEnergy = null;
          renderStep();
          scheduleNextTick();
        } else {
          stopPlayback();
        }
      }, state.speedMs);
    }

    function startPlayback() {
      if (state.stepIdx >= state.trace.steps.length - 1) {
        state.stepIdx = 0;
        renderStep();
      }
      state.playing = true;
      playBtn.innerHTML = '⏸ Pause';
      scheduleNextTick();
    }

    function rebuildTrace() {
      stopPlayback();
      state.trace = window.GMO_ALGO.traceDP(state.missions, state.budget);
      state.stepIdx = 0;
      state.inspectedEnergy = null;
      slider.max = String(Math.max(0, state.trace.steps.length - 1));
      quickBtns.forEach((b) => b.classList.toggle('active', b.dataset.dpPreset === state.preset));
      renderStep();
    }

    function fmtMissions(list) {
      return list.slice().sort((a, b) => a - b).map((id) => `M${id}`).join(',');
    }

    function renderDPMatrix(arr, opts) {
      const updatedSet = new Set(opts.updatedIndices || []);
      const prevArr = opts.prevDp || null;
      const headers = arr.map((_, e) => `<th class="e-head">${e}</th>`).join('');

      const rewardCells = arr.map((entry, e) => {
        let cls = 'dp-mcell';
        if (opts.bestEnergy !== null && e === opts.bestEnergy) {
          cls += ' best-final';
        } else if (opts.retainedIndex !== null && opts.retainedIndex !== undefined && e === opts.retainedIndex) {
          cls += ' retained-target';
        } else if (opts.highlightTarget !== null && e === opts.highlightTarget && updatedSet.has(e)) {
          cls += ' updated';
        } else if (opts.highlightE1 !== null && e === opts.highlightE1) {
          cls += ' source-e1';
        } else if (opts.highlightE2 !== null && e === opts.highlightE2) {
          cls += ' source-e2';
        } else if (updatedSet.has(e)) {
          cls += ' updated';
        } else if (entry === null) {
          cls += ' unreachable';
        } else if (prevArr && prevArr[e] !== null) {
          cls += ' previous';
        } else {
          cls += ' reachable';
        }

        if (opts.interactive && state.inspectedEnergy === e) {
          cls += ' inspected';
        }

        const rText = entry === null ? '—' : String(entry.reward);
        const title = entry === null
          ? `Energy ${e}: Unreachable (None)`
          : `Energy ${e}: Max reward ${entry.reward} using [${fmtMissions(entry.missions)}] (click to inspect)`;

        return `<td class="${cls}"${opts.interactive ? ` data-energy="${e}"` : ''} title="${title}">${rText}</td>`;
      }).join('');

      const missionCells = arr.map((entry) => {
        const mText = entry === null ? '—' : fmtMissions(entry.missions);
        return `<td class="dp-msub" style="${entry === null ? 'color:#486178;' : ''}" title="${mText}">${mText}</td>`;
      }).join('');

      return `
        <div class="dp-matrix-wrap">
          <table class="dp-matrix" role="table">
            <thead>
              <tr><th class="row-label">⚡ Energy</th>${headers}</tr>
            </thead>
            <tbody>
              <tr><th class="row-label">🏆 Reward</th>${rewardCells}</tr>
              <tr><th class="row-label">Missions</th>${missionCells}</tr>
            </tbody>
          </table>
        </div>
      `;
    }

    function renderInspector(step) {
      const e = state.inspectedEnergy !== null
        ? state.inspectedEnergy
        : (step.bestEnergy !== null ? step.bestEnergy : step.highlightTarget);

      if (e === null || e === undefined || !step.dp || e >= step.dp.length) {
        inspectorBox.innerHTML = `<span style="color:var(--text-muted);">Click any energy cell in the DP table to inspect its exact reward and mission subset.</span>`;
        return;
      }

      const entry = step.dp[e];
      if (!entry) {
        inspectorBox.innerHTML = `<strong>dp[${e}] = None</strong> — No valid dependency-respecting subset uses exactly <strong>${e}</strong> energy at this stage.`;
        return;
      }
      inspectorBox.innerHTML = `<strong>dp[${e}]</strong> → <span class="er-icon">🏆</span> Reward: <strong style="color:var(--yellow);">${entry.reward}</strong> &nbsp;|&nbsp; Missions: <strong style="color:var(--green-accent);">[${fmtMissions(entry.missions)}]</strong> &nbsp;|&nbsp; <span class="er-icon">⚡</span> Budget left: <strong>${state.budget - e}</strong>`;
    }

    function renderRightDetails(step) {
      const blocks = [];

      // Current calculation breakdown card
      if (step.currentCalc) {
        const c = step.currentCalc;
        const badgeCls =
          c.outcome === 'improved' ? 'badge-heuristic' :
          c.outcome === 'new' ? 'badge-example' : 'badge-warn';
        const outcomeLabel =
          c.outcome === 'improved' ? 'UPDATED (BEATS PREVIOUS)' :
          c.outcome === 'new' ? 'NEWLY REACHABLE STATE' : 'RETAINED (NOT IMPROVED)';

        blocks.push(`
          <div class="calc-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px;">
              <span class="calc-card-title" style="margin:0;">Current Calculation</span>
              <span class="badge ${badgeCls}" style="padding:2px 8px;font-size:0.62rem;">${outcomeLabel}</span>
            </div>
            <div class="calc-line"><span><span class="er-icon">⚡</span> Energy sum (e1 + e2):</span><strong>${c.e1} + ${c.e2} = ${c.totalEnergy}</strong></div>
            <div class="calc-line"><span><span class="er-icon">🏆</span> Reward sum (r1 + r2):</span><strong>${c.r1} + ${c.r2} = ${c.totalReward}</strong></div>
            <div class="calc-line"><span>Previous new_dp[${c.totalEnergy}]:</span><strong>${c.prevReward === null ? 'None (unreachable)' : c.prevReward}</strong></div>
            <div class="calc-line"><span>Decision:</span><strong style="color:${c.outcome === 'retained' ? 'var(--pink)' : 'var(--yellow)'};">${c.outcome === 'retained' ? `Keep ${c.prevReward} (${c.totalReward} ≤ ${c.prevReward})` : `Store ${c.totalReward}`}</strong></div>
            <div class="calc-line"><span>Combined subset:</span><strong style="color:var(--green-accent);">[${fmtMissions(c.mergedMissions)}]</strong></div>
          </div>
        `);
      }

      // Skip-child vs Include-child comparison box
      if (step.skipVsInclude) {
        const s = step.skipVsInclude;
        blocks.push(`
          <div class="calc-card">
            <div class="calc-card-title">Skip vs Include Child M${s.childId}</div>
            <div class="skip-compare-grid">
              <div class="skip-box">
                <div style="color:#B7A8FF;font-weight:700;margin-bottom:3px;">Skip M${s.childId}</div>
                <div>Preserves <strong>${s.skipStates}</strong> existing state(s) via <code>dp.copy()</code>.</div>
              </div>
              <div class="skip-box include">
                <div style="color:var(--yellow);font-weight:700;margin-bottom:3px;">Include M${s.childId}</div>
                <div><strong>${s.includeUpdates}</strong> updated, <strong>${s.retainedCount}</strong> retained after comparison.</div>
              </div>
            </div>
          </div>
        `);
      }

      // Live transition log for current merge
      if (step.calcLog && step.calcLog.length) {
        const items = step.calcLog.slice().reverse().map((ev) => {
          const isCur = step.currentCalc &&
            ev.e1 === step.currentCalc.e1 &&
            ev.e2 === step.currentCalc.e2 &&
            ev.totalEnergy === step.currentCalc.totalEnergy;
          const tag = ev.outcome === 'new' ? 'NEW' : ev.outcome === 'improved' ? 'UPD' : 'KEEP';
          return `
            <div class="log-item ${ev.outcome}${isCur ? ' current' : ''}">
              <span>(${ev.e1}E+${ev.e2}E=${ev.totalEnergy}E) ${ev.r1}+${ev.r2}=${ev.totalReward}</span>
              <span style="font-weight:700;">${tag}</span>
            </div>`;
        }).join('');

        blocks.push(`
          <div class="calc-card">
            <div class="calc-card-title">Merge Transition Log (${step.calcLog.length} evaluated)</div>
            <div class="transition-log">${items}</div>
          </div>
        `);
      }

      // Final Root DP Table reward comparison bars (Stage 8)
      if (step.phase === 'final-table' && step.scanCandidates && step.scanCandidates.length) {
        const maxR = Math.max(...step.scanCandidates.map((c) => c.reward), 1);
        const rows = step.scanCandidates.map((c) => `
          <div class="mini-bar-row${c.isBest ? ' winner' : ''}">
            <span class="mbr-lbl">e = ${c.energy}</span>
            <div class="bar-track"><div class="bar-fill ${c.isBest ? 'winner' : 'dp'}" style="width:${Math.max(4, (100 * c.reward) / maxR)}%;"></div></div>
            <span class="mbr-val"><span class="er-icon">🏆</span> ${c.reward}${c.isBest ? ' ★' : ''}</span>
          </div>`).join('');

        blocks.push(`
          <div class="calc-card" style="border-color:rgba(82,224,168,0.45);">
            <div class="calc-card-title" style="color:var(--green-accent);">Root Reward Comparison (Reachable States)</div>
            <div class="mini-bar-list">${rows}</div>
          </div>
        `);
      }

      // Return-to-parent visual banner
      if (step.phase === 'return' && step.returningFrom !== null) {
        blocks.push(`
          <div class="calc-card" style="border-color:rgba(197,166,255,0.55);background:rgba(38,29,69,0.5);">
            <div class="calc-card-title" style="color:#D8C9FF;">Recursive Return ↑</div>
            <div style="color:var(--white);font-size:0.84rem;">
              Returning <code>dp[0..${state.budget}]</code> from <strong>M${step.returningFrom}</strong> → back to parent <strong>M${step.returningTo}</strong> to merge.
            </div>
          </div>
        `);
      }

      // Recovery summary card
      if (step.phase === 'recover') {
        const sel = step.selectedMissions.slice().sort((a, b) => a - b);
        blocks.push(`
          <div class="calc-card" style="border-color:rgba(82,224,168,0.55);background:rgba(16,51,44,0.35);">
            <div class="calc-card-title" style="color:var(--green-accent);">Optimal Solution Summary</div>
            <div class="calc-line"><span>Selected missions:</span><strong style="color:var(--green-accent);">${sel.length ? sel.map((id) => `M${id}`).join(', ') : 'None'}</strong></div>
            <div class="calc-line"><span><span class="er-icon">⚡</span> Energy used:</span><strong>${step.bestEnergy} / ${state.budget}</strong></div>
            <div class="calc-line"><span><span class="er-icon">⚡</span> Remaining energy:</span><strong>${state.budget - step.bestEnergy}</strong></div>
            <div class="calc-line"><span><span class="er-icon">🏆</span> Total reward:</span><strong style="color:var(--yellow);">${step.bestReward}</strong></div>
          </div>
        `);
      }

      calcDetailBox.innerHTML = blocks.join('');
    }

    function renderStep() {
      const steps = state.trace.steps;
      const step = steps[state.stepIdx];

      slider.value = String(state.stepIdx);
      counter.textContent = `Step ${state.stepIdx + 1} / ${steps.length}`;
      prevBtn.disabled = state.stepIdx === 0;
      nextBtn.disabled = state.stepIdx >= steps.length - 1;

      // Explanation card (answers What / Why / What Changes concisely)
      let phaseCls = 'step-explanation';
      if (step.phase === 'merge' || step.phase === 'merge-complete' || step.phase === 'return') phaseCls += ' phase-merge';
      else if (step.phase === 'skip-copy') phaseCls += ' phase-skip';
      else if (step.phase === 'recover') phaseCls += ' phase-done';

      const dpEduMap = {
        intro:            ['Load validated mission tree & budget.', 'Ensure one root, positive energies, and no cycles.', `Ready to fill dp[0..${state.budget}] bottom-up.`],
        enter:            [`Start solve(M${step.activeNode}).`, 'Parent must be solved using its descendants.', `Pushed M${step.activeNode} onto the call stack.`],
        'too-big':        [`Prune M${step.activeNode} subtree.`, 'Cost exceeds budget; descendants need parent.', 'Returns all-None DP table immediately.'],
        init:             [`Seed M${step.activeNode} base state.`, 'Taking M' + step.activeNode + ' alone is the first valid subset.', 'Only its own energy slot becomes reachable.'],
        recurse:          [`Recurse into child M${step.activeChild}.`, 'Need child DP table before merging into parent.', `Moves focus down to solve(M${step.activeChild}).`],
        'skip-copy':      ['Copy current table via dp.copy().', 'Skipping the child subtree is always allowed.', 'Baseline states stay safe during merging.'],
        merge:            ['Test combining parent + child state.', 'Find higher reward for the same exact energy.', step.currentCalc && step.currentCalc.outcome === 'retained' ? 'Kept existing reward (candidate did not beat it).' : 'Updated destination slot in new_dp.'],
        'merge-complete': [`Finish merging M${step.activeChild} → M${step.activeNode}.`, 'Compare skip-child snapshot vs merged result.', `M${step.activeNode} now holds best choices with or without M${step.activeChild}.`],
        return:           [`Return M${step.returningFrom}'s table ↑.`, `Parent M${step.returningTo} needs this solved subtree.`, `Pops solve(M${step.returningFrom}) back to parent.`],
        'node-done':      ['Finalize root DP table.', 'All child subtrees have been merged.', 'Ready to compare every reachable energy state.'],
        'final-table':    ['Scan all reachable root states.', 'Maximum reward could occur below full budget.', 'Highlights the highest-reward energy slot.'],
        recover:          ['Recover optimal mission subset.', 'Each DP slot stores its winning mission list.', 'Displays optimal missions, ⚡ energy & 🏆 reward.'],
      };
      const edu = dpEduMap[step.phase];
      const eduHtml = edu ? `
        <div class="edu-triad">
          <div><span>What:</span> ${edu[0]}</div>
          <div><span>Why:</span> ${edu[1]}</div>
          <div><span>Result:</span> ${edu[2]}</div>
        </div>` : '';

      explainBox.className = phaseCls;
      explainBox.innerHTML = `
        <span class="step-phase-tag">${step.phaseLabel}</span>
        <h4>${step.title}</h4>
        <p>${step.explanation}</p>
        ${eduHtml}
        ${step.formula ? `<div class="merge-formula">${step.formula}</div>` : ''}
      `;

      // Call stack
      if (step.stack && step.stack.length) {
        const retBadge = step.phase === 'return' && step.returningFrom !== null
          ? `<span class="stack-chip returning-chip">↑ returning M${step.returningFrom}</span>`
          : '';
        stackBox.innerHTML = `<span style="color:var(--text-muted);margin-right:4px;">Call stack:</span>` +
          step.stack.map((id, i) => `<span class="stack-chip${i === step.stack.length - 1 ? ' top' : ''}">solve(M${id})</span>`).join('<span style="color:var(--text-muted);">→</span>') +
          retBadge;
      } else {
        stackBox.innerHTML = `<span style="color:var(--text-muted);">Call stack: idle</span>`;
      }

      // Tree highlights
      const statusMap = {};
      if (step.phase === 'recover') {
        for (const m of state.missions) {
          statusMap[m.id] = step.selectedMissions.includes(m.id) ? 'selected' : 'locked';
        }
      } else {
        for (const id of step.completedNodes) statusMap[id] = 'completed';
        if (step.activeNode !== null) statusMap[step.activeNode] = step.phase === 'return' ? 'returning' : 'active';
        if (step.activeChild !== null) statusMap[step.activeChild] = 'child';
      }

      treeBox.innerHTML = window.GMO_TREE.renderMissionTreeSVG(state.missions, {
        budget: state.budget,
        statusMap,
        compact: true,
        animatedEdges: !document.body.classList.contains('reduce-motion'),
      });

      // Center: Main DP Table (Energy / Reward / Missions rows)
      if (step.phase === 'recover' || step.phase === 'final-table') {
        dpTableTitle.textContent = `Final Root DP Table — dp[0..${state.budget}] (M${state.trace.root})`;
      } else if (step.activeNode !== null) {
        const label = (step.phase === 'merge' || step.phase === 'skip-copy' || step.phase === 'merge-complete') ? 'new_dp' : 'dp';
        dpTableTitle.textContent = `Node M${step.activeNode} — ${label}[0..${state.budget}]`;
      } else {
        dpTableTitle.textContent = `DP Table — dp[0..${state.budget}]`;
      }

      dpTableBox.innerHTML = renderDPMatrix(step.dp, {
        updatedIndices: step.updatedIndices,
        retainedIndex: step.retainedIndex ?? null,
        prevDp: step.prevDp,
        highlightE1: step.highlightE1,
        highlightE2: null,
        highlightTarget: step.highlightTarget,
        bestEnergy: step.bestEnergy,
        interactive: true,
      });

      // Clickable cell inspection
      dpTableBox.querySelectorAll('td.dp-mcell[data-energy]').forEach((cell) => {
        cell.addEventListener('click', () => {
          state.inspectedEnergy = Number(cell.dataset.energy);
          renderStep();
        });
      });

      // 4-Step Animated Merge Bridge Flow Banner
      if (step.currentCalc) {
        const c = step.currentCalc;
        const outCls = c.outcome === 'retained' ? 'out-keep' : 'out-new';
        const outText = c.outcome === 'retained'
          ? `KEEP dp[${c.totalEnergy}] = 🏆${c.prevReward}`
          : `STORE new_dp[${c.totalEnergy}] = 🏆${c.totalReward}`;
        mergeBridgeBox.style.display = 'flex';
        mergeBridgeBox.innerHTML = `
          <span class="merge-step-box e1"><em>1. Parent</em><strong>dp[${c.e1}] = 🏆${c.r1}</strong></span>
          <span class="merge-op">+</span>
          <span class="merge-step-box e2"><em>2. Child</em><strong>child[${c.e2}] = 🏆${c.r2}</strong></span>
          <span class="merge-op">=</span>
          <span class="merge-step-box combo"><em>3. Combine</em><strong>⚡${c.totalEnergy} · 🏆${c.totalReward}</strong></span>
          <span class="merge-op">→</span>
          <span class="merge-step-box ${outCls}"><em>4. ${c.outcome === 'retained' ? 'Retained' : (c.outcome === 'improved' ? 'Improved' : 'New')}</em><strong>${outText}</strong></span>
        `;
      } else {
        mergeBridgeBox.style.display = 'none';
      }

      // Child DP Table
      if (step.childDp) {
        childPanel.style.display = 'block';
        childTitle.textContent = `Child Subtree Table — child_dp[0..${state.budget}] (M${step.activeChild})`;
        childTableBox.innerHTML = renderDPMatrix(step.childDp, {
          updatedIndices: [],
          retainedIndex: null,
          prevDp: null,
          highlightE1: null,
          highlightE2: step.highlightE2,
          highlightTarget: null,
          bestEnergy: null,
          interactive: false,
        });
      } else {
        childPanel.style.display = 'none';
      }

      // Before-merge table for explicit Before-vs-After view
      if (step.beforeDp && (step.phase === 'merge-complete' || step.phase === 'skip-copy')) {
        beforePanel.style.display = 'block';
        beforeTableBox.innerHTML = renderDPMatrix(step.beforeDp, {
          updatedIndices: [],
          retainedIndex: null,
          prevDp: null,
          highlightE1: null,
          highlightE2: null,
          highlightTarget: null,
          bestEnergy: null,
          interactive: false,
        });
      } else {
        beforePanel.style.display = 'none';
      }

      renderInspector(step);
      renderRightDetails(step);
    }

    const editorApi = window.GMO_TREE.buildMissionEditor(editorContainer, state, () => {
      rebuildTrace();
    });

    quickBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.dpPreset;
        if (!window.GMO_ALGO.PRESETS[key]) return;
        state.preset = key;
        state.missions = window.GMO_ALGO.cloneMissions(window.GMO_ALGO.PRESETS[key].missions);
        state.budget = window.GMO_ALGO.PRESETS[key].budget;
        editorApi.refresh();
        rebuildTrace();
      });
    });

    prevBtn.addEventListener('click', () => {
      stopPlayback();
      if (state.stepIdx > 0) { state.stepIdx -= 1; state.inspectedEnergy = null; renderStep(); }
    });

    nextBtn.addEventListener('click', () => {
      stopPlayback();
      if (state.stepIdx < state.trace.steps.length - 1) { state.stepIdx += 1; state.inspectedEnergy = null; renderStep(); }
    });

    playBtn.addEventListener('click', () => {
      if (state.playing) stopPlayback();
      else startPlayback();
    });

    resetBtn.addEventListener('click', () => {
      stopPlayback();
      state.stepIdx = 0;
      state.inspectedEnergy = null;
      renderStep();
    });

    speedSel.addEventListener('change', (e) => {
      state.speedMs = Number(e.target.value);
      if (state.playing) {
        scheduleNextTick(); // seamless speed update without restarting playback
      }
    });

    slider.addEventListener('input', (e) => {
      stopPlayback();
      state.stepIdx = Number(e.target.value);
      state.inspectedEnergy = null;
      renderStep();
    });

    rebuildTrace();

    window.GMO_DP_VIZ = {
      stopPlayback,
      loadPreset(key) {
        if (!window.GMO_ALGO.PRESETS[key]) return;
        state.preset = key;
        state.missions = window.GMO_ALGO.cloneMissions(window.GMO_ALGO.PRESETS[key].missions);
        state.budget = window.GMO_ALGO.PRESETS[key].budget;
        editorApi.refresh();
        rebuildTrace();
      },
    };
  }

  window.initDPVisualizer = initDPVisualizer;
})();
