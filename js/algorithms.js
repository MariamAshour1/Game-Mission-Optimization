/* =========================================================
   FAITHFUL JS MIRROR OF dynamic.py, greedy.py, comparison.py
   Includes validation, solvers, step-by-step tracers, presets,
   and deterministic random tree generator.
   ========================================================= */

(function () {
  const PRESETS = {
    main: {
      key: 'main',
      name: 'Main Example (6 Missions · Source Tests)',
      shortName: 'Main Example',
      budget: 10,
      note: 'Exact main test case from dynamic.py and greedy.py. Greedy happens to match DP here (reward 62).',
      missions: [
        { id: 1, parent: null, energy: 3, reward: 10 },
        { id: 2, parent: 1, energy: 2, reward: 15 },
        { id: 3, parent: 1, energy: 4, reward: 20 },
        { id: 4, parent: 2, energy: 2, reward: 25 },
        { id: 5, parent: 2, energy: 3, reward: 12 },
        { id: 6, parent: 3, energy: 2, reward: 18 },
      ],
    },
    trap: {
      key: 'trap',
      name: 'Greedy Trap (4 Missions · Source Counterexample)',
      shortName: 'Greedy Trap',
      budget: 7,
      note: 'Exact counterexample from comparison.py. Mission 4 lures Greedy (R/E = 1.5 > 1.0), blocking Mission 3 (reward 100)!',
      missions: [
        { id: 1, parent: null, energy: 1, reward: 1 },
        { id: 2, parent: 1, energy: 1, reward: 1 },
        { id: 3, parent: 2, energy: 5, reward: 100 },
        { id: 4, parent: 1, energy: 2, reward: 3 },
      ],
    },
    campaign: {
      key: 'campaign',
      name: 'Example Tree (8 Missions · Multi-Branch)',
      shortName: '8-Node Example',
      budget: 11,
      note: 'Additional sample dependency tree illustrating deeper branching across 4 levels (example data).',
      missions: [
        { id: 1, parent: null, energy: 2, reward: 8 },
        { id: 2, parent: 1, energy: 3, reward: 18 },
        { id: 3, parent: 1, energy: 2, reward: 11 },
        { id: 4, parent: 2, energy: 3, reward: 22 },
        { id: 5, parent: 2, energy: 2, reward: 9 },
        { id: 6, parent: 3, energy: 4, reward: 36 },
        { id: 7, parent: 3, energy: 2, reward: 10 },
        { id: 8, parent: 4, energy: 2, reward: 15 },
      ],
    },
  };

  function cloneMissions(missions) {
    return missions.map((m) => ({
      id: m.id,
      parent: m.parent === null || m.parent === undefined || m.parent === '' ? null : Number(m.parent),
      energy: Number(m.energy),
      reward: Number(m.reward),
    }));
  }

  function validateTree(missions, budget) {
    if (!Number.isInteger(budget) || budget < 0) {
      throw new Error('Budget must be a non-negative integer.');
    }
    if (!Array.isArray(missions) || missions.length === 0) {
      throw new Error('At least one mission is required.');
    }

    const children = new Map();
    const data = new Map();

    for (const m of missions) {
      const id = Number(m.id);
      if (!Number.isInteger(id)) {
        throw new Error(`Invalid mission id: ${m.id}`);
      }
      if (data.has(id)) {
        throw new Error(`Duplicate mission id: ${id}`);
      }
      if (!Number.isInteger(m.energy) || m.energy <= 0) {
        throw new Error(`Mission ${id} must have positive integer energy.`);
      }
      if (!Number.isFinite(m.reward) || m.reward < 0) {
        throw new Error(`Mission ${id} must have non-negative reward.`);
      }
      data.set(id, { id, parent: m.parent === null ? null : Number(m.parent), energy: m.energy, reward: m.reward });
      children.set(id, []);
    }

    const roots = [];
    for (const m of data.values()) {
      if (m.parent === null) {
        roots.push(m.id);
      } else {
        if (!data.has(m.parent)) {
          throw new Error(`Mission ${m.id} has unknown parent ${m.parent}.`);
        }
        children.get(m.parent).push(m.id);
      }
    }

    // Cycle check (same walk-up check as Python)
    for (const id of data.keys()) {
      const visited = new Set();
      let current = id;
      while (current !== null) {
        if (visited.has(current)) {
          throw new Error(`Cycle detected involving mission ${current}.`);
        }
        visited.add(current);
        current = data.get(current).parent;
      }
    }

    if (roots.length !== 1) {
      throw new Error('There must be exactly one root.');
    }

    const root = roots[0];
    const reachable = new Set();
    const stack = [root];
    while (stack.length > 0) {
      const node = stack.pop();
      if (!reachable.has(node)) {
        reachable.add(node);
        for (const c of children.get(node)) {
          stack.push(c);
        }
      }
    }

    if (reachable.size !== data.size) {
      throw new Error('Some missions are not connected to the root.');
    }

    return { root, children, data };
  }

  function computeTreeHeight(root, children) {
    let maxH = 0;
    function dfs(node, depth) {
      if (depth > maxH) maxH = depth;
      for (const c of children.get(node)) {
        dfs(c, depth + 1);
      }
    }
    dfs(root, 1);
    return maxH;
  }

  function cloneDP(dp) {
    return dp.map((entry) => (entry === null ? null : { reward: entry.reward, missions: entry.missions.slice() }));
  }

  // Faithful mirror of dynamic.py: tree_knapsack
  function treeKnapsack(missions, budget) {
    const { root, children, data } = validateTree(missions, budget);

    function solve(node) {
      const energy = data.get(node).energy;
      const reward = data.get(node).reward;

      if (energy > budget) {
        return new Array(budget + 1).fill(null);
      }

      const dp = new Array(budget + 1).fill(null);
      dp[energy] = { reward, missions: [node] };

      for (const child of children.get(node)) {
        const childDp = solve(child);
        const newDp = dp.slice(); // shallow copy is safe since we replace entries, never mutate

        for (let e1 = 0; e1 <= budget; e1++) {
          if (dp[e1] === null) continue;
          for (let e2 = 0; e2 <= budget - e1; e2++) {
            if (childDp[e2] === null) continue;
            const totalEnergy = e1 + e2;
            const totalReward = dp[e1].reward + childDp[e2].reward;
            if (newDp[totalEnergy] === null || totalReward > newDp[totalEnergy].reward) {
              newDp[totalEnergy] = {
                reward: totalReward,
                missions: dp[e1].missions.concat(childDp[e2].missions),
              };
            }
          }
        }

        dp.splice(0, dp.length, ...newDp);
      }

      return dp;
    }

    const finalDp = solve(root);
    let bestReward = 0;
    let bestEnergy = 0;
    let bestMissions = [];

    for (let e = 0; e <= budget; e++) {
      if (finalDp[e] !== null && finalDp[e].reward > bestReward) {
        bestReward = finalDp[e].reward;
        bestEnergy = e;
        bestMissions = finalDp[e].missions;
      }
    }

    return {
      selected_missions: bestMissions,
      total_energy: bestEnergy,
      total_reward: bestReward,
      final_dp: finalDp,
    };
  }

  // Faithful mirror of greedy.py: tree_greedy
  function treeGreedy(missions, budget) {
    const { root, children, data } = validateTree(missions, budget);

    const selected = [];
    let totalEnergy = 0;
    let totalReward = 0;
    const available = [root];

    while (available.length > 0) {
      const affordable = available.filter((n) => totalEnergy + data.get(n).energy <= budget);
      if (affordable.length === 0) break;

      // Exact Python max() behavior: strict '>' keeps first maximum on ties
      let best = affordable[0];
      let bestRatio = data.get(best).reward / data.get(best).energy;
      for (let i = 1; i < affordable.length; i++) {
        const cand = affordable[i];
        const ratio = data.get(cand).reward / data.get(cand).energy;
        if (ratio > bestRatio) {
          best = cand;
          bestRatio = ratio;
        }
      }

      const idx = available.indexOf(best);
      available.splice(idx, 1);

      selected.push(best);
      totalEnergy += data.get(best).energy;
      totalReward += data.get(best).reward;

      for (const c of children.get(best)) {
        available.push(c);
      }
    }

    return {
      selected_missions: selected,
      total_energy: totalEnergy,
      total_reward: totalReward,
    };
  }

  // Detailed step tracer for Tree Knapsack DP (matches dynamic.py line-for-line)
  function traceDP(missions, budget) {
    const { root, children, data } = validateTree(missions, budget);
    const steps = [];
    const stack = [];
    const completedNodes = [];
    const emptyArr = new Array(budget + 1).fill(null);
    const verboseMerge = budget <= 14;

    steps.push({
      phase: 'intro',
      phaseLabel: 'Stage 1 · Tree Loaded',
      title: `Original Mission Dependency Tree (Root: M${root}, Budget: ${budget})`,
      explanation: `Validated ${data.size} connected missions with no cycles and a single root M${root}. Tree Knapsack will process subtrees bottom-up, building a table dp[0..${budget}] where dp[e] stores (max reward, selected missions) using exactly e energy.`,
      activeNode: null,
      activeChild: null,
      stack: [],
      completedNodes: [],
      dp: cloneDP(emptyArr),
      childDp: null,
      prevDp: null,
      updatedIndices: [],
      highlightE1: null,
      highlightE2: null,
      highlightTarget: null,
      formula: null,
      selectedMissions: [],
      bestEnergy: null,
      bestReward: null,
    });

    function solve(node) {
      stack.push(node);
      const m = data.get(node);
      const nodeChildren = children.get(node);

      steps.push({
        phase: 'enter',
        phaseLabel: 'Stage 2 · Enter Node',
        title: `Begin processing solve(M${node})`,
        explanation: `Mission M${node} costs E = ${m.energy} energy and gives R = ${m.reward} reward.${nodeChildren.length ? ` Children to merge after initializing: ${nodeChildren.map((c) => `M${c}`).join(', ')}.` : ' It is a leaf mission with no children.'}`,
        activeNode: node,
        activeChild: null,
        stack: stack.slice(),
        completedNodes: completedNodes.slice(),
        dp: cloneDP(emptyArr),
        childDp: null,
        prevDp: null,
        updatedIndices: [],
        highlightE1: null,
        highlightE2: null,
        highlightTarget: null,
        formula: null,
        selectedMissions: [],
        bestEnergy: null,
        bestReward: null,
      });

      if (m.energy > budget) {
        steps.push({
          phase: 'too-big',
          phaseLabel: 'Stage 3 · Pruned',
          title: `M${node} exceeds budget (${m.energy} > ${budget})`,
          explanation: `Because selecting any mission requires its parent, M${node} and its entire subtree are unreachable. Return [None] * ${budget + 1}.`,
          activeNode: node,
          activeChild: null,
          stack: stack.slice(),
          completedNodes: completedNodes.slice(),
          dp: cloneDP(emptyArr),
          childDp: null,
          prevDp: null,
          updatedIndices: [],
          highlightE1: null,
          highlightE2: null,
          highlightTarget: null,
          formula: `energy (${m.energy}) > budget (${budget}) → return all None`,
          selectedMissions: [],
          bestEnergy: null,
          bestReward: null,
        });
        completedNodes.push(node);
        stack.pop();
        return new Array(budget + 1).fill(null);
      }

      // Initialize DP table for node
      let dp = new Array(budget + 1).fill(null);
      dp[m.energy] = { reward: m.reward, missions: [node] };

      steps.push({
        phase: 'init',
        phaseLabel: 'Stage 3 · Initialize DP Table',
        title: `Initialize dp[${m.energy}] = (${m.reward}, [M${node}])`,
        explanation: `Taking only M${node} (without any children yet) consumes exactly ${m.energy} energy for reward ${m.reward}. Every other energy slot remains unreachable (None) for now.`,
        activeNode: node,
        activeChild: null,
        stack: stack.slice(),
        completedNodes: completedNodes.slice(),
        dp: cloneDP(dp),
        childDp: null,
        prevDp: cloneDP(emptyArr),
        updatedIndices: [m.energy],
        highlightE1: null,
        highlightE2: null,
        highlightTarget: m.energy,
        formula: `dp[${m.energy}] = (${m.reward}, [M${node}])`,
        selectedMissions: [],
        bestEnergy: null,
        bestReward: null,
      });

      // Process each child
      for (let ci = 0; ci < nodeChildren.length; ci++) {
        const child = nodeChildren[ci];

        steps.push({
          phase: 'recurse',
          phaseLabel: 'Stage 4 · Process Child Subtree',
          title: `Recurse into child M${child} of M${node}`,
          explanation: `Before merging into M${node}'s DP table, solve(M${child}) must compute all optimal states for M${child}'s subtree (child ${ci + 1} of ${nodeChildren.length}).`,
          activeNode: node,
          activeChild: child,
          stack: stack.slice(),
          completedNodes: completedNodes.slice(),
          dp: cloneDP(dp),
          childDp: null,
          prevDp: null,
          updatedIndices: [],
          highlightE1: null,
          highlightE2: null,
          highlightTarget: null,
          formula: `child_dp = solve(M${child})`,
          selectedMissions: [],
          bestEnergy: null,
          bestReward: null,
        });

        const childDp = solve(child);
        const beforeMergeDp = cloneDP(dp);
        const newDp = cloneDP(dp);

        // Explicitly demonstrate skipping the child is allowed
        steps.push({
          phase: 'skip-copy',
          phaseLabel: 'Stage 6 · Skip-Child Baseline',
          title: `Copy new_dp = dp.copy() before merging M${child}`,
          explanation: `Starting new_dp as an exact copy of M${node}'s current table preserves every state where child subtree M${child} is completely skipped (0 energy spent on M${child}). Merging can only keep or improve rewards.`,
          activeNode: node,
          activeChild: child,
          stack: stack.slice(),
          completedNodes: completedNodes.slice(),
          dp: cloneDP(newDp),
          childDp: cloneDP(childDp),
          prevDp: beforeMergeDp,
          updatedIndices: [],
          highlightE1: null,
          highlightE2: null,
          highlightTarget: null,
          formula: `new_dp = dp.copy()  # skipping M${child} is always allowed`,
          selectedMissions: [],
          bestEnergy: null,
          bestReward: null,
        });

        const updatedAll = [];
        const updateRecords = [];
        const calcLog = [];

        // Pre-compute exact Python merge pairs for rich calculation details
        const evalPairs = [];
        const simDp = cloneDP(dp);
        for (let e1 = 0; e1 <= budget; e1++) {
          if (dp[e1] === null) continue;
          for (let e2 = 0; e2 <= budget - e1; e2++) {
            if (childDp[e2] === null) continue;
            const totalEnergy = e1 + e2;
            const r1 = dp[e1].reward;
            const r2 = childDp[e2].reward;
            const totalReward = r1 + r2;
            const prevEntry = simDp[totalEnergy];
            const prevReward = prevEntry === null ? null : prevEntry.reward;
            const outcome = prevEntry === null ? 'new' : (totalReward > prevEntry.reward ? 'improved' : 'retained');
            if (outcome !== 'retained') {
              simDp[totalEnergy] = {
                reward: totalReward,
                missions: dp[e1].missions.concat(childDp[e2].missions),
              };
            }
            evalPairs.push({
              e1, r1, m1: dp[e1].missions.slice(),
              e2, r2, m2: childDp[e2].missions.slice(),
              totalEnergy, totalReward, prevReward, outcome,
              mergedMissions: dp[e1].missions.concat(childDp[e2].missions),
            });
          }
        }

        // Now step through actual merges faithfully (updating newDp in exact Python order)
        for (let pi = 0; pi < evalPairs.length; pi++) {
          const ev = evalPairs[pi];
          const { e1, e2, totalEnergy, totalReward, prevReward, outcome } = ev;

          if (outcome !== 'retained') {
            newDp[totalEnergy] = {
              reward: totalReward,
              missions: ev.mergedMissions.slice(),
            };
            if (!updatedAll.includes(totalEnergy)) updatedAll.push(totalEnergy);
            updateRecords.push(ev);
          }

          calcLog.push(ev);

          if (verboseMerge && evalPairs.length <= 24) {
            const actionWord =
              outcome === 'new' ? 'NEW STATE' :
              outcome === 'improved' ? 'IMPROVED' : 'RETAINED';
            steps.push({
              phase: 'merge',
              phaseLabel: outcome === 'retained' ? 'State Merge · Compare & Retain' : 'State Merge · Update DP Table',
              title: outcome === 'retained'
                ? `Keep new_dp[${totalEnergy}] = ${prevReward} (candidate ${totalReward} ≤ ${prevReward})`
                : `Set new_dp[${totalEnergy}] = ${totalReward} (M${node} + M${child})`,
              explanation: outcome === 'new'
                ? `Combining dp[${e1}] (${ev.r1}) and child_dp[${e2}] (${ev.r2}) reaches previously unreachable energy e = ${totalEnergy} with reward ${totalReward}.`
                : outcome === 'improved'
                  ? `Combining dp[${e1}] (${ev.r1}) and child_dp[${e2}] (${ev.r2}) gives ${totalReward}, which beats the existing value ${prevReward} at e = ${totalEnergy}. State updated!`
                  : `Combining dp[${e1}] (${ev.r1}) and child_dp[${e2}] (${ev.r2}) gives ${totalReward}, which does not beat the existing value ${prevReward} at e = ${totalEnergy}. Existing state is retained.`,
              activeNode: node,
              activeChild: child,
              stack: stack.slice(),
              completedNodes: completedNodes.slice(),
              dp: cloneDP(newDp),
              childDp: cloneDP(childDp),
              prevDp: beforeMergeDp,
              beforeDp: beforeMergeDp,
              updatedIndices: outcome === 'retained' ? [] : [totalEnergy],
              retainedIndex: outcome === 'retained' ? totalEnergy : null,
              highlightE1: e1,
              highlightE2: e2,
              highlightTarget: totalEnergy,
              currentCalc: ev,
              calcLog: calcLog.slice(),
              skipVsInclude: {
                childId: child,
                skipStates: beforeMergeDp.filter(Boolean).length,
                includeUpdates: updateRecords.length,
                retainedCount: calcLog.filter((x) => x.outcome === 'retained').length,
              },
              formula: `${e1}E + ${e2}E = ${totalEnergy}E   |   ${ev.r1}R + ${ev.r2}R = ${totalReward}R   →   ${actionWord}`,
              selectedMissions: [],
              bestEnergy: null,
              bestReward: null,
            });
          }
        }

        if (!verboseMerge || evalPairs.length > 24) {
          steps.push({
            phase: 'merge',
            phaseLabel: 'State Merge Summary',
            title: `Merged M${child} into M${node} (${updatedAll.length} state${updatedAll.length === 1 ? '' : 's'} updated)`,
            explanation: updatedAll.length > 0
              ? `Evaluated ${evalPairs.length} valid (e1, e2) pairs with e1 + e2 ≤ ${budget}. States ${updatedAll.map((e) => `e=${e}`).join(', ')} were newly reached or improved; ${evalPairs.length - updateRecords.length} candidate(s) were retained.`
              : `No pair (e1, e2) fit within budget ${budget} or improved an existing state, so all states stayed equal to the skip-child copy.`,
            activeNode: node,
            activeChild: child,
            stack: stack.slice(),
            completedNodes: completedNodes.slice(),
            dp: cloneDP(newDp),
            childDp: cloneDP(childDp),
            prevDp: beforeMergeDp,
            beforeDp: beforeMergeDp,
            updatedIndices: updatedAll,
            retainedIndex: null,
            highlightE1: null,
            highlightE2: null,
            highlightTarget: null,
            currentCalc: updateRecords.length ? updateRecords[updateRecords.length - 1] : null,
            calcLog: calcLog.slice(),
            skipVsInclude: {
              childId: child,
              skipStates: beforeMergeDp.filter(Boolean).length,
              includeUpdates: updateRecords.length,
              retainedCount: evalPairs.length - updateRecords.length,
            },
            formula: `dp = new_dp  (${updateRecords.length} update${updateRecords.length === 1 ? '' : 's'}, ${evalPairs.length - updateRecords.length} retained)`,
            selectedMissions: [],
            bestEnergy: null,
            bestReward: null,
          });
        }

        // Emit explicit Before-vs-After completed merge summary for every child merge
        if (nodeChildren.length && (node === root || updateRecords.length > 0 || childDp.filter(Boolean).length > 1)) {
          steps.push({
            phase: 'merge-complete',
            phaseLabel: 'Merge Complete · Before vs After',
            title: `Finished merging subtree M${child} into M${node}`,
            explanation: `Skipping M${child} kept ${beforeMergeDp.filter(Boolean).length} state(s). Including M${child} added or improved ${updatedAll.length} state(s)${updatedAll.length ? `: ${updatedAll.map((e) => `e=${e}→${newDp[e].reward}`).join(', ')}` : ''}.`,
            activeNode: node,
            activeChild: child,
            stack: stack.slice(),
            completedNodes: completedNodes.slice(),
            dp: cloneDP(newDp),
            childDp: cloneDP(childDp),
            prevDp: beforeMergeDp,
            beforeDp: beforeMergeDp,
            updatedIndices: updatedAll,
            retainedIndex: null,
            highlightE1: null,
            highlightE2: null,
            highlightTarget: null,
            currentCalc: null,
            calcLog: calcLog.slice(),
            skipVsInclude: {
              childId: child,
              skipStates: beforeMergeDp.filter(Boolean).length,
              includeUpdates: updateRecords.length,
              retainedCount: evalPairs.length - updateRecords.length,
            },
            formula: `dp ← new_dp  (after merging M${child} into M${node})`,
            selectedMissions: [],
            bestEnergy: null,
            bestReward: null,
          });
        }

        dp = newDp;
      }

      completedNodes.push(node);
      const reachableCount = dp.filter(Boolean).length;
      const parentId = data.get(node).parent;
      steps.push({
        phase: node === root ? 'node-done' : 'return',
        phaseLabel: node === root
          ? 'Stage 7 · Root Subtree Complete'
          : (nodeChildren.length ? `Return ↑ Subtree M${node} → Parent M${parentId}` : `Return ↑ Leaf M${node} → Parent M${parentId}`),
        title: node === root
          ? `Finished root DP table for M${node}`
          : `Return M${node}'s DP table back to parent M${parentId}`,
        explanation: node === root
          ? `M${node}'s DP table is finalized with ${reachableCount} reachable energy state${reachableCount === 1 ? '' : 's'}. Because M${node} is the root, recursion is complete!`
          : `solve(M${node}) finished with ${reachableCount} reachable energy state${reachableCount === 1 ? '' : 's'}. Returning this table up the call stack to parent M${parentId} so it can be merged.`,
        activeNode: node,
        activeChild: null,
        returningFrom: node === root ? null : node,
        returningTo: node === root ? null : parentId,
        stack: stack.slice(),
        completedNodes: completedNodes.slice(),
        dp: cloneDP(dp),
        childDp: null,
        prevDp: null,
        updatedIndices: [],
        highlightE1: null,
        highlightE2: null,
        highlightTarget: null,
        formula: node === root ? `return dp  # root M${node} complete` : `return dp  # M${node} → parent M${parentId}`,
        selectedMissions: [],
        bestEnergy: null,
        bestReward: null,
      });

      stack.pop();
      return dp;
    }

    const finalDp = solve(root);

    let bestReward = 0;
    let bestEnergy = 0;
    let bestMissions = [];
    const scanCandidates = [];
    for (let e = 0; e <= budget; e++) {
      if (finalDp[e] !== null) {
        scanCandidates.push({ energy: e, reward: finalDp[e].reward, missions: finalDp[e].missions.slice(), isBest: false });
        if (finalDp[e].reward > bestReward) {
          bestReward = finalDp[e].reward;
          bestEnergy = e;
          bestMissions = finalDp[e].missions.slice();
        }
      }
    }
    scanCandidates.forEach((c) => {
      c.isBest = bestMissions.length > 0 && c.energy === bestEnergy;
    });

    steps.push({
      phase: 'final-table',
      phaseLabel: 'Stage 8 · Compare Final Root States',
      title: `Compare all ${scanCandidates.length} reachable state${scanCandidates.length === 1 ? '' : 's'} in dp[0..${budget}]`,
      explanation: `Every reachable entry in the root's final DP table is a valid dependency-respecting subset. Scanning from e = 0 to ${budget} finds the maximum reward.`,
      activeNode: root,
      activeChild: null,
      returningFrom: null,
      returningTo: null,
      stack: [root],
      completedNodes: completedNodes.slice(),
      dp: cloneDP(finalDp),
      childDp: null,
      prevDp: null,
      updatedIndices: [],
      highlightE1: null,
      highlightE2: null,
      highlightTarget: bestMissions.length ? bestEnergy : null,
      scanCandidates,
      formula: `best = max((dp[e] for e in range(${budget + 1}) if dp[e] is not None))`,
      selectedMissions: [],
      bestEnergy: bestMissions.length ? bestEnergy : null,
      bestReward: null,
    });

    steps.push({
      phase: 'recover',
      phaseLabel: 'Stage 9–10 · Optimal Solution Recovered',
      title: bestMissions.length
        ? `Optimal: ${bestMissions.slice().sort((a, b) => a - b).map((id) => `M${id}`).join(', ')} (Reward ${bestReward}, Energy ${bestEnergy}/${budget})`
        : `No mission fits within budget ${budget} (Reward 0)`,
      explanation: bestMissions.length
        ? `The highest reachable entry in the root DP table is dp[${bestEnergy}] with reward ${bestReward}. Its stored mission list gives the globally optimal selection while strictly obeying all parent-child dependencies.`
        : `Even the root mission exceeds the energy budget of ${budget}, so the optimal solution selects no missions.`,
      activeNode: root,
      activeChild: null,
      stack: [],
      completedNodes: completedNodes.slice(),
      dp: cloneDP(finalDp),
      childDp: null,
      prevDp: null,
      updatedIndices: [],
      highlightE1: null,
      highlightE2: null,
      highlightTarget: bestMissions.length ? bestEnergy : null,
      formula: bestMissions.length
        ? `dp[${bestEnergy}] → reward = ${bestReward}, selected = [${bestMissions.join(', ')}]`
        : `selected = [], total_energy = 0, total_reward = 0`,
      selectedMissions: bestMissions,
      bestEnergy,
      bestReward,
    });

    return {
      steps,
      result: {
        selected_missions: bestMissions,
        total_energy: bestEnergy,
        total_reward: bestReward,
      },
      root,
      children,
      data,
    };
  }

  // Detailed step tracer for Greedy (matches greedy.py line-for-line)
  function traceGreedy(missions, budget) {
    const { root, children, data } = validateTree(missions, budget);
    const allIds = Array.from(data.keys()).sort((a, b) => a - b);
    const steps = [];

    function snapshotStatuses(selected, available, affordable, bestId) {
      const selSet = new Set(selected);
      const availSet = new Set(available);
      const affordSet = new Set(affordable);
      return allIds.map((id) => {
        const m = data.get(id);
        const parentSelected = m.parent === null ? true : selSet.has(m.parent);
        let status = 'locked';
        if (selSet.has(id)) status = 'selected';
        else if (id === bestId) status = 'best';
        else if (availSet.has(id)) status = affordSet.has(id) ? 'available' : 'unaffordable';

        return {
          id,
          parent: m.parent,
          energy: m.energy,
          reward: m.reward,
          ratio: m.reward / m.energy,
          parentSelected,
          isAffordable: status === 'selected' || status === 'best' || status === 'available',
          status,
        };
      });
    }

    const selected = [];
    let totalEnergy = 0;
    let totalReward = 0;
    const available = [root];

    steps.push({
      phase: 'intro',
      phaseLabel: 'Step 1 · Start at Root',
      title: `Initialize frontier with root mission M${root}`,
      explanation: `Only M${root} has no prerequisite parent, so it starts in the available frontier. Budget is ${budget}. All other missions remain locked until their parent is selected.`,
      selected: [],
      available: available.slice(),
      affordable: available.filter((n) => data.get(n).energy <= budget),
      best: null,
      unlocked: [],
      totalEnergy: 0,
      totalReward: 0,
      remainingEnergy: budget,
      rows: snapshotStatuses([], available, available.filter((n) => data.get(n).energy <= budget), null),
      formula: `available = [M${root}]   |   remaining_energy = ${budget}`,
    });

    while (available.length > 0) {
      const affordable = available.filter((n) => totalEnergy + data.get(n).energy <= budget);

      if (affordable.length === 0) {
        steps.push({
          phase: 'stop',
          phaseLabel: 'No Affordable Missions',
          title: `Stop: remaining ${available.length} available mission${available.length === 1 ? '' : 's'} exceed remaining energy (${budget - totalEnergy})`,
          explanation: `Available mission(s) ${available.map((id) => `M${id} (E=${data.get(id).energy})`).join(', ')} cannot fit in the remaining energy budget of ${budget - totalEnergy}. The loop terminates.`,
          selected: selected.slice(),
          available: available.slice(),
          affordable: [],
          best: null,
          unlocked: [],
          totalEnergy,
          totalReward,
          remainingEnergy: budget - totalEnergy,
          rows: snapshotStatuses(selected, available, [], null),
          formula: `affordable = []  →  break`,
        });
        break;
      }

      // Evaluate ratios & pick max (first-max tie-break like Python)
      let best = affordable[0];
      let bestRatio = data.get(best).reward / data.get(best).energy;
      const candidateDetails = affordable.map((id) => ({
        id,
        energy: data.get(id).energy,
        reward: data.get(id).reward,
        ratio: data.get(id).reward / data.get(id).energy,
      }));
      for (let i = 1; i < affordable.length; i++) {
        const cand = affordable[i];
        const ratio = data.get(cand).reward / data.get(cand).energy;
        if (ratio > bestRatio) {
          best = cand;
          bestRatio = ratio;
        }
      }

      const unaffordable = available.filter((n) => totalEnergy + data.get(n).energy > budget);
      const unaffordableReasons = unaffordable.map((id) => {
        const e = data.get(id).energy;
        return `M${id} needs ${e} energy, but only ${budget - totalEnergy} remains (${totalEnergy} + ${e} = ${totalEnergy + e} > ${budget}).`;
      });

      const runnersUp = candidateDetails
        .filter((c) => c.id !== best)
        .sort((a, b) => b.ratio - a.ratio);

      const whyChosen = runnersUp.length === 0
        ? `M${best} is the only affordable mission in the frontier (${data.get(best).reward} / ${data.get(best).energy} = ${bestRatio.toFixed(2)}).`
        : `M${best} has the highest R/E ratio (${bestRatio.toFixed(2)}), ${bestRatio > runnersUp[0].ratio ? `beating M${runnersUp[0].id} (${runnersUp[0].ratio.toFixed(2)})` : `tying M${runnersUp[0].id} (${runnersUp[0].ratio.toFixed(2)}) and winning by first-maximum order`}.`;

      const ratioSummary = affordable
        .map((id) => `M${id}: ${data.get(id).reward}/${data.get(id).energy}=${(data.get(id).reward / data.get(id).energy).toFixed(2)}`)
        .join(' ,  ');

      steps.push({
        phase: 'evaluate',
        phaseLabel: best === root ? 'Calculate Root Ratio (R / E)' : 'Evaluate Available Ratios (R / E)',
        title: `Highest affordable ratio: M${best} (${bestRatio.toFixed(2)} reward/energy)`,
        explanation: `Checking all ${available.length} available mission(s): ${affordable.length} fit within remaining energy ${budget - totalEnergy}. ${whyChosen}`,
        selected: selected.slice(),
        available: available.slice(),
        affordable: affordable.slice(),
        unaffordable,
        best,
        unlocked: [],
        candidates: candidateDetails.slice().sort((a, b) => b.ratio - a.ratio).map((c) => ({
          id: c.id,
          energy: c.energy,
          reward: c.reward,
          ratio: c.ratio,
          isBest: c.id === best,
        })),
        totalEnergy,
        totalReward,
        energyBefore: budget - totalEnergy,
        energyAfter: budget - totalEnergy - data.get(best).energy,
        remainingEnergy: budget - totalEnergy,
        whyChosen,
        unaffordableReasons,
        rows: snapshotStatuses(selected, available, affordable, best),
        formula: ratioSummary,
      });

      // Select best and update energy/reward
      const bm = data.get(best);
      const energyBefore = budget - totalEnergy;
      available.splice(available.indexOf(best), 1);
      selected.push(best);
      totalEnergy += bm.energy;
      totalReward += bm.reward;
      const energyAfter = budget - totalEnergy;

      const unlocked = children.get(best).slice();
      for (const c of unlocked) {
        available.push(c);
      }

      steps.push({
        phase: unlocked.length ? 'unlock' : 'select',
        phaseLabel: unlocked.length ? 'Select & Unlock Children' : 'Select Mission',
        title: `Select M${best} (+${bm.reward} reward, -${bm.energy} energy)${unlocked.length ? ` → Unlock ${unlocked.map((c) => `M${c}`).join(', ')}` : ''}`,
        explanation: `Remaining energy dropped from ${energyBefore} → ${energyAfter} (total used: ${totalEnergy}/${budget}), and total reward grew to ${totalReward}.${unlocked.length ? ` Because M${best}'s prerequisite is now satisfied, child mission(s) ${unlocked.map((c) => `M${c}`).join(', ')} are unlocked into the available frontier.` : ` M${best} is a leaf mission with no children to unlock.`}`,
        selected: selected.slice(),
        available: available.slice(),
        affordable: available.filter((n) => totalEnergy + data.get(n).energy <= budget),
        unaffordable: available.filter((n) => totalEnergy + data.get(n).energy > budget),
        best,
        unlocked,
        totalEnergy,
        totalReward,
        energyBefore,
        energyAfter,
        deltaEnergy: bm.energy,
        remainingEnergy: energyAfter,
        whyChosen: `Selected M${best} (${bm.reward}/${bm.energy} = ${bestRatio.toFixed(2)}).`,
        unaffordableReasons: available
          .filter((n) => totalEnergy + data.get(n).energy > budget)
          .map((id) => `M${id} needs ${data.get(id).energy} energy, but only ${energyAfter} remains (${totalEnergy} + ${data.get(id).energy} > ${budget}).`),
        rows: snapshotStatuses(selected, available, available.filter((n) => totalEnergy + data.get(n).energy <= budget), null),
        formula: `selected = [${selected.map((id) => `M${id}`).join(', ')}]   |   remaining: ${energyBefore} → ${energyAfter}   |   reward = ${totalReward}`,
      });
    }

    // Compare against exact DP solely to show optimality honesty note at the end
    const dpCheck = treeKnapsack(missions, budget);
    const matched = totalReward === dpCheck.total_reward;

    steps.push({
      phase: 'done',
      phaseLabel: 'Final Greedy Result',
      title: selected.length
        ? `Greedy picked ${selected.map((id) => `M${id}`).join(', ')} → Reward ${totalReward} (Energy ${totalEnergy}/${budget})`
        : `No missions selected (Reward 0)`,
      explanation: matched
        ? `On this specific input, Greedy happened to achieve the same reward (${dpCheck.total_reward}) as exact DP. Remember: Greedy is a heuristic and does NOT guarantee optimality in general.`
        : `Notice the gap! Greedy achieved reward ${totalReward}, whereas exact Dynamic Programming finds reward ${dpCheck.total_reward} (a difference of ${dpCheck.total_reward - totalReward} reward points). Greedy makes locally optimal ratio choices that can block high-reward descendants.`,
      selected: selected.slice(),
      available: available.slice(),
      affordable: [],
      best: null,
      unlocked: [],
      totalEnergy,
      totalReward,
      remainingEnergy: budget - totalEnergy,
      rows: snapshotStatuses(selected, available, [], null),
      formula: `Greedy = ${totalReward}   vs   Exact DP = ${dpCheck.total_reward}   (${matched ? 'matched on this input' : `missed optimum by ${dpCheck.total_reward - totalReward}`})`,
      dpOptimalReward: dpCheck.total_reward,
      dpOptimalEnergy: dpCheck.total_energy,
      dpOptimalMissions: dpCheck.selected_missions.slice().sort((a, b) => a - b),
      matchedOptimal: matched,
    });

    return {
      steps,
      result: {
        selected_missions: selected,
        total_energy: totalEnergy,
        total_reward: totalReward,
      },
      dpCheck,
      root,
      children,
      data,
    };
  }

  // Deterministic PRNG (Mulberry32) for reproducible live browser tree generation
  function createRng(seed) {
    let t = seed >>> 0;
    return function () {
      t += 0x6D2B79F5;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  function randInt(rng, min, max) {
    return min + Math.floor(rng() * (max - min + 1));
  }

  // Mirrors comparison.py: generate_tree (max 3 children per node)
  function generateRandomTree(n, seed) {
    const rng = createRng(seed);
    const missions = [{ id: 1, parent: null, energy: randInt(rng, 1, 10), reward: randInt(rng, 1, 50) }];
    const openParents = [1];
    const childCount = { 1: 0 };

    for (let newId = 2; newId <= n; newId++) {
      const idx = Math.floor(rng() * openParents.length);
      const parent = openParents[idx];
      missions.push({
        id: newId,
        parent,
        energy: randInt(rng, 1, 10),
        reward: randInt(rng, 1, 50),
      });

      childCount[parent] += 1;
      if (childCount[parent] === 3) {
        openParents.splice(idx, 1);
      }
      childCount[newId] = 0;
      openParents.push(newId);
    }
    return missions;
  }

  function runBothTimed(missions, budget) {
    const t0 = performance.now();
    const dp = treeKnapsack(missions, budget);
    const dpMs = performance.now() - t0;

    const t1 = performance.now();
    const greedy = treeGreedy(missions, budget);
    const greedyMs = performance.now() - t1;

    return { dp, dpMs, greedy, greedyMs };
  }

  function runBenchmarkRow(n, trials, opts) {
    let dpReward = 0;
    let greedyReward = 0;
    let dpMs = 0;
    let greedyMs = 0;
    let greedyOptimal = 0;

    for (let trial = 0; trial < trials; trial++) {
      const missions = generateRandomTree(n, n * 1000 + trial);
      let b;
      if (opts.budget !== undefined && opts.budget !== null) {
        b = opts.budget;
      } else {
        const totalEnergy = missions.reduce((acc, m) => acc + m.energy, 0);
        b = Math.max(1, Math.floor(totalEnergy * opts.budgetFraction));
      }
      const res = runBothTimed(missions, b);
      dpReward += res.dp.total_reward;
      greedyReward += res.greedy.total_reward;
      dpMs += res.dpMs;
      greedyMs += res.greedyMs;
      if (res.greedy.total_reward === res.dp.total_reward) greedyOptimal += 1;
    }

    return {
      dpReward: dpReward / trials,
      greedyReward: greedyReward / trials,
      greedyPercentOfDp: dpReward > 0 ? (100 * greedyReward) / dpReward : 100,
      optimalPercent: (100 * greedyOptimal) / trials,
      dpMs: dpMs / trials,
      greedyMs: greedyMs / trials,
    };
  }

  window.GMO_ALGO = {
    PRESETS,
    cloneMissions,
    validateTree,
    computeTreeHeight,
    treeKnapsack,
    treeGreedy,
    traceDP,
    traceGreedy,
    generateRandomTree,
    runBothTimed,
    runBenchmarkRow,
  };
})();
