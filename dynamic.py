def tree_knapsack(missions, budget):
    if budget < 0:
        raise ValueError("Budget cannot be negative.")

    children = {}
    mission_data = {}

    for mission in missions:
        mission_id = mission["id"]

        if mission_id in mission_data:
            raise ValueError(f"Duplicate mission id: {mission_id}")

        if mission["energy"] <= 0:
            raise ValueError(f"Mission {mission_id} must have positive energy.")

        mission_data[mission_id] = mission
        children[mission_id] = []

    for mission in missions:
        parent = mission["parent"]

        if parent is not None:
            if parent not in mission_data:
                raise ValueError(f"Mission {mission['id']} has unknown parent {parent}.")

            children[parent].append(mission["id"])

    # Detect cycles by walking parent pointers from each mission
    for mission_id in mission_data:
        visited = set()
        current = mission_id

        while current is not None:
            if current in visited:
                raise ValueError(f"Cycle detected involving mission {current}.")

            visited.add(current)
            current = mission_data[current]["parent"]

    roots = [m["id"] for m in missions if m["parent"] is None]

    if len(roots) != 1:
        raise ValueError("There must be exactly one root.")

    root = roots[0]

    # Verify all missions are reachable from the single root
    reachable = set()
    stack = [root]

    while stack:
        node = stack.pop()

        if node not in reachable:
            reachable.add(node)
            stack.extend(children[node])

    if len(reachable) != len(mission_data):
        raise ValueError("Some missions are not connected to the root.")

    def solve(node):
        energy = mission_data[node]["energy"]
        reward = mission_data[node]["reward"]

        if energy > budget:
            return [None] * (budget + 1)

        # dp[e] = (best reward, selected missions) using exactly e energy
        dp = [None] * (budget + 1)
        dp[energy] = (reward, [node])

        for child in children[node]:
            child_dp = solve(child)
            new_dp = dp.copy()  # skipping the child is always allowed

            for e1 in range(budget + 1):
                if dp[e1] is None:
                    continue

                for e2 in range(budget - e1 + 1):
                    if child_dp[e2] is None:
                        continue

                    total_energy = e1 + e2
                    total_reward = dp[e1][0] + child_dp[e2][0]

                    if (new_dp[total_energy] is None
                            or total_reward > new_dp[total_energy][0]):
                        new_dp[total_energy] = (
                            total_reward,
                            dp[e1][1] + child_dp[e2][1],
                        )

            dp = new_dp

        return dp

    dp = solve(root)

    best_reward = 0
    best_energy = 0
    best_missions = []

    for energy in range(budget + 1):
        if dp[energy] is not None and dp[energy][0] > best_reward:
            best_reward = dp[energy][0]
            best_energy = energy
            best_missions = dp[energy][1]

    return {
        "selected_missions": best_missions,
        "total_energy": best_energy,
        "total_reward": best_reward,
    }


def expect_error(missions, budget=5):
    try:
        tree_knapsack(missions, budget)
    except ValueError:
        return

    raise AssertionError("Expected ValueError.")


def run_tests():
    missions = [
        {"id": 1, "parent": None, "energy": 3, "reward": 10},
        {"id": 2, "parent": 1, "energy": 2, "reward": 15},
        {"id": 3, "parent": 1, "energy": 4, "reward": 20},
        {"id": 4, "parent": 2, "energy": 2, "reward": 25},
        {"id": 5, "parent": 2, "energy": 3, "reward": 12},
        {"id": 6, "parent": 3, "energy": 2, "reward": 18},
    ]

    result = tree_knapsack(missions, 10)
    assert result["total_reward"] == 62
    assert sorted(result["selected_missions"]) == [1, 2, 4, 5]

    assert tree_knapsack(missions, 3)["total_reward"] == 10

    result = tree_knapsack(missions, 2)
    assert result["selected_missions"] == []
    assert result["total_reward"] == 0

    # Greedy trap counterexample: optimal solution is [1, 2, 3] with reward 102
    trap = [
        {"id": 1, "parent": None, "energy": 1, "reward": 1},
        {"id": 2, "parent": 1, "energy": 1, "reward": 1},
        {"id": 3, "parent": 2, "energy": 5, "reward": 100},
        {"id": 4, "parent": 1, "energy": 2, "reward": 3},
    ]
    result = tree_knapsack(trap, 7)
    assert result["total_reward"] == 102
    assert sorted(result["selected_missions"]) == [1, 2, 3]

    expect_error([{"id": 1, "parent": 99, "energy": 1, "reward": 1}])

    expect_error([
        {"id": 1, "parent": None, "energy": 1, "reward": 1},
        {"id": 2, "parent": 3, "energy": 1, "reward": 1},
        {"id": 3, "parent": 2, "energy": 1, "reward": 1},
    ])

    expect_error([
        {"id": 1, "parent": None, "energy": 1, "reward": 1},
        {"id": 2, "parent": 2, "energy": 1, "reward": 1},
    ])

    expect_error([
        {"id": 1, "parent": None, "energy": 1, "reward": 1},
        {"id": 2, "parent": None, "energy": 1, "reward": 1},
    ])

    expect_error([
        {"id": 1, "parent": None, "energy": 1, "reward": 1},
        {"id": 1, "parent": None, "energy": 1, "reward": 1},
    ])

    expect_error([{"id": 1, "parent": None, "energy": 0, "reward": 1}])
    expect_error([{"id": 1, "parent": None, "energy": 1, "reward": 1}], budget=-1)

    print("All tests passed!")


if __name__ == "__main__":
    run_tests()
