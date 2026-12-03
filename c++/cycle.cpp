#include <iostream>
#include <vector>
using namespace std;

const int N = 1e5 + 5;
int n;
int m;
vector<int> adj[N];
int state[N];
bool hasCycle = false;

void input() {
    int u, v;
    cin >> n >> m;
    for (int i = 0; i < m; ++i) {
        cin >> u >> v;
        adj[u].push_back(v);
    }
}

void dfs(int u) {
    state[u] = 1;
    for (int v : adj[u]) {
        if (state[v] == 1) {
            hasCycle = true;
        }
        else if (state[v] == 0) {
            dfs(v);
        }
    }
    state[u] = 2;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    input();
    for (int i = 1; i <= n; ++i) {
        if (state[i] == 0) dfs(i);
    }
    cout << (hasCycle ? "YES" : "NO") << '\n';
    return 0;
}
