// Cycle detection on the resource allocation graph: a translation of the
// student's C++ DFS. Pure (CLAUDE.md §3): sys is never modified.

// Vertices: process i -> i, resource j -> n + j.
// request[i][j] > 0 -> edge i -> n+j; allocation[i][j] > 0 -> edge n+j -> i.
function buildGraph(sys) {
  // C++: vector<int> adj[N];  Array.from, not fill([]), so each vertex gets its own array.
  const adj = Array.from({ length: sys.n + sys.m }, () => []);
  for (let i = 0; i < sys.n; i++) {
    for (let j = 0; j < sys.m; j++) {
      if (sys.request[i][j] > 0) adj[i].push(sys.n + j);
      if (sys.allocation[i][j] > 0) adj[sys.n + j].push(i);
    }
  }
  return adj;
}

/**
 * Reports whether the resource allocation graph contains a directed cycle.
 * With one instance per resource type a cycle means deadlock; with several
 * instances it is necessary but not sufficient.
 *
 * @param {SystemState} sys  reads n, m, allocation [n][m] and request [n][m]
 * @returns {boolean} true if a cycle exists
 */
export function hasCycle(sys) {
  // C++: vector<int> adj[N]; int state[N]; bool hasCycle = false;
  // state: 0 = not visited, 1 = on the current DFS path, 2 = finished.
  // The flag is cycleFound because hasCycle is this function's name.
  const adj = buildGraph(sys);
  const state = new Array(sys.n + sys.m).fill(0);
  let cycleFound = false;

  // Closure: dfs sees adj, state and cycleFound like C++ globals, but fresh on every call.
  function dfs(u) {
    state[u] = 1;                        // C++: state[u] = 1;
    for (const v of adj[u]) {            // C++: for (int v : adj[u])
      if (state[v] === 1) cycleFound = true;   // C++: if (state[v] == 1) hasCycle = true;
      else if (state[v] === 0) dfs(v);         // C++: else if (state[v] == 0) dfs(v);
    }
    state[u] = 2;                        // C++: state[u] = 2;
  }

  // C++ main: for i in 1..n: if (state[i] == 0) dfs(i);  — here over all n+m vertices
  for (let i = 0; i < sys.n + sys.m; i++) {
    if (state[i] === 0) dfs(i);
  }
  return cycleFound;
}
