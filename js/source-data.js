/* Verbatim Python source files synced directly from dynamic.py, greedy.py, comparison.py */

window.PROJECT_SOURCE_FILES = {
  "dynamic.py": {
    name: "dynamic.py",
    badge: "DP \u00b7 Exact Optimal",
    color: "#8B78E6",
    description: "Bottom-up Tree Knapsack dynamic programming with tree validation and unit tests.",
    content: "def tree_knapsack(missions, budget):\n    if budget < 0:\n        raise ValueError(\"Budget cannot be negative.\")\n\n    children = {}\n    mission_data = {}\n\n    for mission in missions:\n        mission_id = mission[\"id\"]\n\n        if mission_id in mission_data:\n            raise ValueError(f\"Duplicate mission id: {mission_id}\")\n\n        if mission[\"energy\"] <= 0:\n            raise ValueError(f\"Mission {mission_id} must have positive energy.\")\n\n        mission_data[mission_id] = mission\n        children[mission_id] = []\n\n    for mission in missions:\n        parent = mission[\"parent\"]\n\n        if parent is not None:\n            if parent not in mission_data:\n                raise ValueError(f\"Mission {mission['id']} has unknown parent {parent}.\")\n\n            children[parent].append(mission[\"id\"])\n\n    # Detect cycles by walking parent pointers from each mission\n    for mission_id in mission_data:\n        visited = set()\n        current = mission_id\n\n        while current is not None:\n            if current in visited:\n                raise ValueError(f\"Cycle detected involving mission {current}.\")\n\n            visited.add(current)\n            current = mission_data[current][\"parent\"]\n\n    roots = [m[\"id\"] for m in missions if m[\"parent\"] is None]\n\n    if len(roots) != 1:\n        raise ValueError(\"There must be exactly one root.\")\n\n    root = roots[0]\n\n    # Verify all missions are reachable from the single root\n    reachable = set()\n    stack = [root]\n\n    while stack:\n        node = stack.pop()\n\n        if node not in reachable:\n            reachable.add(node)\n            stack.extend(children[node])\n\n    if len(reachable) != len(mission_data):\n        raise ValueError(\"Some missions are not connected to the root.\")\n\n    def solve(node):\n        energy = mission_data[node][\"energy\"]\n        reward = mission_data[node][\"reward\"]\n\n        if energy > budget:\n            return [None] * (budget + 1)\n\n        # dp[e] = (best reward, selected missions) using exactly e energy\n        dp = [None] * (budget + 1)\n        dp[energy] = (reward, [node])\n\n        for child in children[node]:\n            child_dp = solve(child)\n            new_dp = dp.copy()  # skipping the child is always allowed\n\n            for e1 in range(budget + 1):\n                if dp[e1] is None:\n                    continue\n\n                for e2 in range(budget - e1 + 1):\n                    if child_dp[e2] is None:\n                        continue\n\n                    total_energy = e1 + e2\n                    total_reward = dp[e1][0] + child_dp[e2][0]\n\n                    if (new_dp[total_energy] is None\n                            or total_reward > new_dp[total_energy][0]):\n                        new_dp[total_energy] = (\n                            total_reward,\n                            dp[e1][1] + child_dp[e2][1],\n                        )\n\n            dp = new_dp\n\n        return dp\n\n    dp = solve(root)\n\n    best_reward = 0\n    best_energy = 0\n    best_missions = []\n\n    for energy in range(budget + 1):\n        if dp[energy] is not None and dp[energy][0] > best_reward:\n            best_reward = dp[energy][0]\n            best_energy = energy\n            best_missions = dp[energy][1]\n\n    return {\n        \"selected_missions\": best_missions,\n        \"total_energy\": best_energy,\n        \"total_reward\": best_reward,\n    }\n\n\ndef expect_error(missions, budget=5):\n    try:\n        tree_knapsack(missions, budget)\n    except ValueError:\n        return\n\n    raise AssertionError(\"Expected ValueError.\")\n\n\ndef run_tests():\n    missions = [\n        {\"id\": 1, \"parent\": None, \"energy\": 3, \"reward\": 10},\n        {\"id\": 2, \"parent\": 1, \"energy\": 2, \"reward\": 15},\n        {\"id\": 3, \"parent\": 1, \"energy\": 4, \"reward\": 20},\n        {\"id\": 4, \"parent\": 2, \"energy\": 2, \"reward\": 25},\n        {\"id\": 5, \"parent\": 2, \"energy\": 3, \"reward\": 12},\n        {\"id\": 6, \"parent\": 3, \"energy\": 2, \"reward\": 18},\n    ]\n\n    result = tree_knapsack(missions, 10)\n    assert result[\"total_reward\"] == 62\n    assert sorted(result[\"selected_missions\"]) == [1, 2, 4, 5]\n\n    assert tree_knapsack(missions, 3)[\"total_reward\"] == 10\n\n    result = tree_knapsack(missions, 2)\n    assert result[\"selected_missions\"] == []\n    assert result[\"total_reward\"] == 0\n\n    # Greedy trap counterexample: optimal solution is [1, 2, 3] with reward 102\n    trap = [\n        {\"id\": 1, \"parent\": None, \"energy\": 1, \"reward\": 1},\n        {\"id\": 2, \"parent\": 1, \"energy\": 1, \"reward\": 1},\n        {\"id\": 3, \"parent\": 2, \"energy\": 5, \"reward\": 100},\n        {\"id\": 4, \"parent\": 1, \"energy\": 2, \"reward\": 3},\n    ]\n    result = tree_knapsack(trap, 7)\n    assert result[\"total_reward\"] == 102\n    assert sorted(result[\"selected_missions\"]) == [1, 2, 3]\n\n    expect_error([{\"id\": 1, \"parent\": 99, \"energy\": 1, \"reward\": 1}])\n\n    expect_error([\n        {\"id\": 1, \"parent\": None, \"energy\": 1, \"reward\": 1},\n        {\"id\": 2, \"parent\": 3, \"energy\": 1, \"reward\": 1},\n        {\"id\": 3, \"parent\": 2, \"energy\": 1, \"reward\": 1},\n    ])\n\n    expect_error([\n        {\"id\": 1, \"parent\": None, \"energy\": 1, \"reward\": 1},\n        {\"id\": 2, \"parent\": 2, \"energy\": 1, \"reward\": 1},\n    ])\n\n    expect_error([\n        {\"id\": 1, \"parent\": None, \"energy\": 1, \"reward\": 1},\n        {\"id\": 2, \"parent\": None, \"energy\": 1, \"reward\": 1},\n    ])\n\n    expect_error([\n        {\"id\": 1, \"parent\": None, \"energy\": 1, \"reward\": 1},\n        {\"id\": 1, \"parent\": None, \"energy\": 1, \"reward\": 1},\n    ])\n\n    expect_error([{\"id\": 1, \"parent\": None, \"energy\": 0, \"reward\": 1}])\n    expect_error([{\"id\": 1, \"parent\": None, \"energy\": 1, \"reward\": 1}], budget=-1)\n\n    print(\"All tests passed!\")\n\n\nif __name__ == \"__main__\":\n    run_tests()\n",
  },

  "greedy.py": {
    name: "greedy.py",
    badge: "Greedy \u00b7 Ratio Heuristic",
    color: "#FFD447",
    description: "Reward-to-energy ratio heuristic with frontier unlocking and unit tests.",
    content: "def tree_greedy(missions, budget):\n    if budget < 0:\n        raise ValueError(\"Budget cannot be negative.\")\n\n    children = {}\n    data = {}\n\n    for mission in missions:\n        mission_id = mission[\"id\"]\n\n        if mission_id in data:\n            raise ValueError(f\"Duplicate mission id: {mission_id}\")\n\n        if mission[\"energy\"] <= 0:\n            raise ValueError(f\"Mission {mission_id} must have positive energy.\")\n\n        data[mission_id] = mission\n        children[mission_id] = []\n\n    roots = []\n\n    for mission in missions:\n        parent = mission[\"parent\"]\n\n        if parent is None:\n            roots.append(mission[\"id\"])\n        else:\n            if parent not in data:\n                raise ValueError(f\"Mission {mission['id']} has unknown parent {parent}.\")\n\n            children[parent].append(mission[\"id\"])\n\n    # Detect cycles by walking parent pointers from each mission\n    for mission_id in data:\n        visited = set()\n        current = mission_id\n\n        while current is not None:\n            if current in visited:\n                raise ValueError(f\"Cycle detected involving mission {current}.\")\n\n            visited.add(current)\n            current = data[current][\"parent\"]\n\n    if len(roots) != 1:\n        raise ValueError(\"There must be exactly one root.\")\n\n    root = roots[0]\n\n    # Verify all missions belong to the same connected tree\n    reachable = set()\n    stack = [root]\n\n    while stack:\n        node = stack.pop()\n\n        if node not in reachable:\n            reachable.add(node)\n            stack.extend(children[node])\n\n    if len(reachable) != len(data):\n        raise ValueError(\"Some missions are not connected to the root.\")\n\n    selected = []\n    total_energy = 0\n    total_reward = 0\n\n    available = [root]  # frontier of missions whose parent is selected\n\n    while available:\n        affordable = [\n            node for node in available\n            if total_energy + data[node][\"energy\"] <= budget\n        ]\n\n        if not affordable:\n            break\n\n        # Choose highest reward-to-energy ratio among affordable missions\n        best = max(\n            affordable,\n            key=lambda n: data[n][\"reward\"] / data[n][\"energy\"]\n        )\n\n        available.remove(best)\n\n        selected.append(best)\n        total_energy += data[best][\"energy\"]\n        total_reward += data[best][\"reward\"]\n\n        available.extend(children[best])\n\n    return {\n        \"selected_missions\": selected,\n        \"total_energy\": total_energy,\n        \"total_reward\": total_reward,\n    }\n\n\ndef expect_error(missions, budget=5):\n    try:\n        tree_greedy(missions, budget)\n    except ValueError:\n        return\n\n    raise AssertionError(\"Expected ValueError.\")\n\n\ndef run_tests():\n    missions = [\n        {\"id\": 1, \"parent\": None, \"energy\": 3, \"reward\": 10},\n        {\"id\": 2, \"parent\": 1, \"energy\": 2, \"reward\": 15},\n        {\"id\": 3, \"parent\": 1, \"energy\": 4, \"reward\": 20},\n        {\"id\": 4, \"parent\": 2, \"energy\": 2, \"reward\": 25},\n        {\"id\": 5, \"parent\": 2, \"energy\": 3, \"reward\": 12},\n        {\"id\": 6, \"parent\": 3, \"energy\": 2, \"reward\": 18},\n    ]\n\n    # Greedy happens to match optimal DP on this example\n    result = tree_greedy(missions, 10)\n    assert result[\"total_reward\"] == 62\n    assert sorted(result[\"selected_missions\"]) == [1, 2, 4, 5]\n\n    result = tree_greedy(missions, 2)\n    assert result[\"selected_missions\"] == []\n    assert result[\"total_reward\"] == 0\n\n    # Greedy trap counterexample: greedy picks [1, 2, 4] (5) instead of [1, 2, 3] (102)\n    trap = [\n        {\"id\": 1, \"parent\": None, \"energy\": 1, \"reward\": 1},\n        {\"id\": 2, \"parent\": 1, \"energy\": 1, \"reward\": 1},\n        {\"id\": 3, \"parent\": 2, \"energy\": 5, \"reward\": 100},\n        {\"id\": 4, \"parent\": 1, \"energy\": 2, \"reward\": 3},\n    ]\n    result = tree_greedy(trap, 7)\n    assert result[\"total_reward\"] == 5\n    assert sorted(result[\"selected_missions\"]) == [1, 2, 4]\n\n    expect_error([{\"id\": 1, \"parent\": 99, \"energy\": 1, \"reward\": 1}])\n\n    expect_error([\n        {\"id\": 1, \"parent\": None, \"energy\": 1, \"reward\": 1},\n        {\"id\": 2, \"parent\": 3, \"energy\": 1, \"reward\": 1},\n        {\"id\": 3, \"parent\": 2, \"energy\": 1, \"reward\": 1},\n    ])\n\n    expect_error([\n        {\"id\": 1, \"parent\": None, \"energy\": 1, \"reward\": 1},\n        {\"id\": 2, \"parent\": 2, \"energy\": 1, \"reward\": 1},\n    ])\n\n    expect_error([\n        {\"id\": 1, \"parent\": None, \"energy\": 1, \"reward\": 1},\n        {\"id\": 2, \"parent\": None, \"energy\": 1, \"reward\": 1},\n    ])\n\n    expect_error([\n        {\"id\": 1, \"parent\": None, \"energy\": 1, \"reward\": 1},\n        {\"id\": 1, \"parent\": None, \"energy\": 1, \"reward\": 1},\n    ])\n\n    expect_error([{\"id\": 1, \"parent\": None, \"energy\": 0, \"reward\": 1}])\n    expect_error([{\"id\": 1, \"parent\": None, \"energy\": 1, \"reward\": 1}], budget=-1)\n\n    print(\"All tests passed!\")\n\n\nif __name__ == \"__main__\":\n    run_tests()\n",
  },

  "comparison.py": {
    name: "comparison.py",
    badge: "Benchmark \u00b7 30 Trials",
    color: "#55C7F2",
    description: "Benchmarks DP vs Greedy on random rooted trees and runs the greedy trap demo.",
    content: "import random\nimport sys\nimport time\n\nfrom dynamic import tree_knapsack\nfrom greedy import tree_greedy\n\nsys.setrecursionlimit(10000)\n\nTRIALS = 30\n\n\ndef generate_tree(n, seed):\n    \"\"\"Generate a random rooted tree with at most 3 children per mission.\"\"\"\n    rng = random.Random(seed)\n    missions = [{\"id\": 1, \"parent\": None,\n                 \"energy\": rng.randint(1, 10), \"reward\": rng.randint(1, 50)}]\n    open_parents = [1]\n    child_count = {1: 0}\n\n    for new_id in range(2, n + 1):\n        parent = rng.choice(open_parents)\n        missions.append({\"id\": new_id, \"parent\": parent,\n                         \"energy\": rng.randint(1, 10),\n                         \"reward\": rng.randint(1, 50)})\n\n        child_count[parent] += 1\n        if child_count[parent] == 3:\n            open_parents.remove(parent)\n\n        child_count[new_id] = 0\n        open_parents.append(new_id)\n\n    return missions\n\n\ndef run_both(missions, budget):\n    \"\"\"Run DP and greedy on the same input and return results with timings.\"\"\"\n    start = time.perf_counter()\n    dp = tree_knapsack(missions, budget)\n    dp_time = time.perf_counter() - start\n\n    start = time.perf_counter()\n    greedy = tree_greedy(missions, budget)\n    greedy_time = time.perf_counter() - start\n\n    # Greedy can never exceed the optimal DP reward\n    assert greedy[\"total_reward\"] <= dp[\"total_reward\"], \"greedy beat DP!\"\n\n    return dp, dp_time, greedy, greedy_time\n\n\ndef compare(n, budget=None, budget_fraction=None):\n    \"\"\"Average DP and greedy metrics over TRIALS random trees of size n.\"\"\"\n    dp_reward = greedy_reward = 0\n    dp_time = greedy_time = 0\n    greedy_optimal = 0\n\n    for trial in range(TRIALS):\n        missions = generate_tree(n, seed=n * 1000 + trial)\n\n        if budget is not None:\n            b = budget\n        else:\n            total_energy = sum(m[\"energy\"] for m in missions)\n            b = max(1, int(total_energy * budget_fraction))\n\n        dp, t1, greedy, t2 = run_both(missions, b)\n\n        dp_reward += dp[\"total_reward\"]\n        greedy_reward += greedy[\"total_reward\"]\n        dp_time += t1\n        greedy_time += t2\n        if greedy[\"total_reward\"] == dp[\"total_reward\"]:\n            greedy_optimal += 1\n\n    return {\n        \"dp_reward\": dp_reward / TRIALS,\n        \"greedy_reward\": greedy_reward / TRIALS,\n        \"greedy_percent_of_dp\": 100 * greedy_reward / dp_reward,\n        \"greedy_optimal_percent\": 100 * greedy_optimal / TRIALS,\n        \"dp_ms\": 1000 * dp_time / TRIALS,\n        \"greedy_ms\": 1000 * greedy_time / TRIALS,\n    }\n\n\ndef print_row(label, r):\n    print(f\"{label:>8} | {r['dp_reward']:8.1f} | {r['greedy_reward']:8.1f} | \"\n          f\"{r['greedy_percent_of_dp']:7.1f}% | {r['greedy_optimal_percent']:7.1f}% | \"\n          f\"{r['dp_ms']:8.2f} | {r['greedy_ms']:8.3f}\")\n\n\ndef print_header(first):\n    print(f\"{first:>8} | {'DP':>8} | {'Greedy':>8} | {'Greedy/DP':>8} | \"\n          f\"{'Optimal':>8} | {'DP ms':>8} | {'Gr. ms':>8}\")\n    print(\"-\" * 70)\n\n\ndef trap_demo():\n    trap = [\n        {\"id\": 1, \"parent\": None, \"energy\": 1, \"reward\": 1},\n        {\"id\": 2, \"parent\": 1, \"energy\": 1, \"reward\": 1},\n        {\"id\": 3, \"parent\": 2, \"energy\": 5, \"reward\": 100},\n        {\"id\": 4, \"parent\": 1, \"energy\": 2, \"reward\": 3},\n    ]\n    dp = tree_knapsack(trap, 7)\n    greedy = tree_greedy(trap, 7)\n    print(\"DP    :\", dp[\"selected_missions\"], \"reward\", dp[\"total_reward\"])\n    print(\"Greedy:\", greedy[\"selected_missions\"], \"reward\", greedy[\"total_reward\"])\n\n\nif __name__ == \"__main__\":\n    print(f\"Averages over {TRIALS} random trees per row.\")\n    print(\"Greedy/DP = greedy reward as a % of DP reward.\")\n    print(\"Optimal   = % of trees where greedy matched DP exactly.\\n\")\n\n    print(\"1) Different tree sizes (fixed budget = 50)\")\n    print_header(\"missions\")\n    for n in [10, 20, 40, 80, 120]:\n        print_row(n, compare(n, budget=50))\n\n    print(\"\\n2) Different budgets (40 missions)\")\n    print_header(\"budget\")\n    for fraction in [0.1, 0.3, 0.6]:\n        print_row(f\"{int(fraction * 100)}%\", compare(40, budget_fraction=fraction))\n\n    print(\"\\n3) Greedy trap (budget 7)\")\n    trap_demo()\n",
  },
};

window.VERIFIED_PYTHON_BENCHMARK = {
  "sourceLabel": "Verified Python run (python comparison.py, 30 random trees per row)",
  "trials": 30,
  "bySize": [
    {
      "label": "10",
      "dpReward": 230.5,
      "greedyReward": 224.6,
      "greedyPercentOfDp": 97.5,
      "optimalPercent": 66.7,
      "dpMs": 0.15,
      "greedyMs": 0.054
    },
    {
      "label": "20",
      "dpReward": 332.6,
      "greedyReward": 305.3,
      "greedyPercentOfDp": 91.8,
      "optimalPercent": 20.0,
      "dpMs": 0.55,
      "greedyMs": 0.112
    },
    {
      "label": "40",
      "dpReward": 384.7,
      "greedyReward": 327.2,
      "greedyPercentOfDp": 85.0,
      "optimalPercent": 10.0,
      "dpMs": 1.0,
      "greedyMs": 0.142
    },
    {
      "label": "80",
      "dpReward": 423.3,
      "greedyReward": 357.1,
      "greedyPercentOfDp": 84.4,
      "optimalPercent": 0.0,
      "dpMs": 2.36,
      "greedyMs": 0.268
    },
    {
      "label": "120",
      "dpReward": 453.9,
      "greedyReward": 363.3,
      "greedyPercentOfDp": 80.0,
      "optimalPercent": 3.3,
      "dpMs": 3.37,
      "greedyMs": 0.365
    }
  ],
  "byBudget": [
    {
      "label": "10%",
      "dpReward": 172.5,
      "greedyReward": 155.9,
      "greedyPercentOfDp": 90.4,
      "optimalPercent": 40.0,
      "dpMs": 0.36,
      "greedyMs": 0.117
    },
    {
      "label": "30%",
      "dpReward": 483.5,
      "greedyReward": 407.2,
      "greedyPercentOfDp": 84.2,
      "optimalPercent": 3.3,
      "dpMs": 1.75,
      "greedyMs": 0.173
    },
    {
      "label": "60%",
      "dpReward": 817.1,
      "greedyReward": 734.3,
      "greedyPercentOfDp": 89.9,
      "optimalPercent": 3.3,
      "dpMs": 3.67,
      "greedyMs": 0.197
    }
  ],
  "trap": {
    "dpMissions": [
      1,
      2,
      3
    ],
    "dpReward": 102,
    "greedyMissions": [
      1,
      4,
      2
    ],
    "greedyReward": 5
  }
};
