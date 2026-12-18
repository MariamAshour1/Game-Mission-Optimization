def tree_greedy(missions, budget):
    if budget < 0:
        raise ValueError("Budget cannot be negative.")

    children = {}
    data = {}

    for mission in missions:
        mission_id = mission["id"]

        if mission_id in data:
            raise ValueError(f"Duplicate mission id: {mission_id}")

        if mission["energy"] <= 0:
            raise ValueError(f"Mission {mission_id} must have positive energy.")

        data[mission_id] = mission
        children[mission_id] = []

    roots = []

    for mission in missions:
        parent = mission["parent"]

        if parent is None:
            roots.append(mission["id"])
        else:
            if parent not in data:
                raise ValueError(f"Mission {mission['id']} has unknown parent {parent}.")

            children[parent].append(mission["id"])

    # Detect cycles by walking parent pointers from each mission
    for mission_id in data:
        visited = set()
        current = mission_id

        while current is not None:
            if current in visited:
                raise ValueError(f"Cycle detected involving mission {current}.")

            visited.add(current)
            current = data[current]["parent"]

    if len(roots) != 1:
        raise ValueError("There must be exactly one root.")

    root = roots[0]

    # Verify all missions belong to the same connected tree
    reachable = set()
    stack = [root]

    while stack:
        node = stack.pop()

        if node not in reachable:
            reachable.add(node)
            stack.extend(children[node])

    if len(reachable) != len(data):
        raise ValueError("Some missions are not connected to the root.")

    selected = []
    total_energy = 0
    total_reward = 0

    available = [root]  # frontier of missions whose parent is selected

    while available:
        affordable = [
            node for node in available
            if total_energy + data[node]["energy"] <= budget
        ]

        if not affordable:
            break

        # Choose highest reward-to-energy ratio among affordable missions
        best = max(
            affordable,
            key=lambda n: data[n]["reward"] / data[n]["energy"]
        )

        available.remove(best)

        selected.append(best)
        total_energy += data[best]["energy"]
        total_reward += data[best]["reward"]

        available.extend(children[best])

    return {
        "selected_missions": selected,
        "total_energy": total_energy,
        "total_reward": total_reward,
    }


def expect_error(missions, budget=5):
    try:
        tree_greedy(missions, budget)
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

    # Greedy happens to match optimal DP on this example
    result = tree_greedy(missions, 10)
    assert result["total_reward"] == 62
    assert sorted(result["selected_missions"]) == [1, 2, 4, 5]

    result = tree_greedy(missions, 2)
    assert result["selected_missions"] == []
    assert result["total_reward"] == 0

    # Greedy trap counterexample: greedy picks [1, 2, 4] (5) instead of [1, 2, 3] (102)
    trap = [
        {"id": 1, "parent": None, "energy": 1, "reward": 1},
        {"id": 2, "parent": 1, "energy": 1, "reward": 1},
        {"id": 3, "parent": 2, "energy": 5, "reward": 100},
        {"id": 4, "parent": 1, "energy": 2, "reward": 3},
    ]
    result = tree_greedy(trap, 7)
    assert result["total_reward"] == 5
    assert sorted(result["selected_missions"]) == [1, 2, 4]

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
