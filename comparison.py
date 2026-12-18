import random
import sys
import time

from dynamic import tree_knapsack
from greedy import tree_greedy

sys.setrecursionlimit(10000)

TRIALS = 30


def generate_tree(n, seed):
    """Generate a random rooted tree with at most 3 children per mission."""
    rng = random.Random(seed)
    missions = [{"id": 1, "parent": None,
                 "energy": rng.randint(1, 10), "reward": rng.randint(1, 50)}]
    open_parents = [1]
    child_count = {1: 0}

    for new_id in range(2, n + 1):
        parent = rng.choice(open_parents)
        missions.append({"id": new_id, "parent": parent,
                         "energy": rng.randint(1, 10),
                         "reward": rng.randint(1, 50)})

        child_count[parent] += 1
        if child_count[parent] == 3:
            open_parents.remove(parent)

        child_count[new_id] = 0
        open_parents.append(new_id)

    return missions


def run_both(missions, budget):
    """Run DP and greedy on the same input and return results with timings."""
    start = time.perf_counter()
    dp = tree_knapsack(missions, budget)
    dp_time = time.perf_counter() - start

    start = time.perf_counter()
    greedy = tree_greedy(missions, budget)
    greedy_time = time.perf_counter() - start

    # Greedy can never exceed the optimal DP reward
    assert greedy["total_reward"] <= dp["total_reward"], "greedy beat DP!"

    return dp, dp_time, greedy, greedy_time


def compare(n, budget=None, budget_fraction=None):
    """Average DP and greedy metrics over TRIALS random trees of size n."""
    dp_reward = greedy_reward = 0
    dp_time = greedy_time = 0
    greedy_optimal = 0

    for trial in range(TRIALS):
        missions = generate_tree(n, seed=n * 1000 + trial)

        if budget is not None:
            b = budget
        else:
            total_energy = sum(m["energy"] for m in missions)
            b = max(1, int(total_energy * budget_fraction))

        dp, t1, greedy, t2 = run_both(missions, b)

        dp_reward += dp["total_reward"]
        greedy_reward += greedy["total_reward"]
        dp_time += t1
        greedy_time += t2
        if greedy["total_reward"] == dp["total_reward"]:
            greedy_optimal += 1

    return {
        "dp_reward": dp_reward / TRIALS,
        "greedy_reward": greedy_reward / TRIALS,
        "greedy_percent_of_dp": 100 * greedy_reward / dp_reward,
        "greedy_optimal_percent": 100 * greedy_optimal / TRIALS,
        "dp_ms": 1000 * dp_time / TRIALS,
        "greedy_ms": 1000 * greedy_time / TRIALS,
    }


def print_row(label, r):
    print(f"{label:>8} | {r['dp_reward']:8.1f} | {r['greedy_reward']:8.1f} | "
          f"{r['greedy_percent_of_dp']:7.1f}% | {r['greedy_optimal_percent']:7.1f}% | "
          f"{r['dp_ms']:8.2f} | {r['greedy_ms']:8.3f}")


def print_header(first):
    print(f"{first:>8} | {'DP':>8} | {'Greedy':>8} | {'Greedy/DP':>8} | "
          f"{'Optimal':>8} | {'DP ms':>8} | {'Gr. ms':>8}")
    print("-" * 70)


def trap_demo():
    trap = [
        {"id": 1, "parent": None, "energy": 1, "reward": 1},
        {"id": 2, "parent": 1, "energy": 1, "reward": 1},
        {"id": 3, "parent": 2, "energy": 5, "reward": 100},
        {"id": 4, "parent": 1, "energy": 2, "reward": 3},
    ]
    dp = tree_knapsack(trap, 7)
    greedy = tree_greedy(trap, 7)
    print("DP    :", dp["selected_missions"], "reward", dp["total_reward"])
    print("Greedy:", greedy["selected_missions"], "reward", greedy["total_reward"])


if __name__ == "__main__":
    print(f"Averages over {TRIALS} random trees per row.")
    print("Greedy/DP = greedy reward as a % of DP reward.")
    print("Optimal   = % of trees where greedy matched DP exactly.\n")

    print("1) Different tree sizes (fixed budget = 50)")
    print_header("missions")
    for n in [10, 20, 40, 80, 120]:
        print_row(n, compare(n, budget=50))

    print("\n2) Different budgets (40 missions)")
    print_header("budget")
    for fraction in [0.1, 0.3, 0.6]:
        print_row(f"{int(fraction * 100)}%", compare(40, budget_fraction=fraction))

    print("\n3) Greedy trap (budget 7)")
    trap_demo()
