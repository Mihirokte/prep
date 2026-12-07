// Lookup for the DSA pattern trace tables. Traces are built on first use and
// then cached, so each algorithm runs once per process.
import type { Trace } from '../trace'
import { ARRAY_TRACES } from './arrays'
import { GRAPH_TRACES } from './graphs'

/** Every pattern key that has a trace, in builder order. */
export const TRACE_PATTERNS: string[] = [
  'two-pointers',
  'sliding-window',
  'fast-slow-pointers',
  'inplace-linkedlist-reversal',
  'modified-binary-search',
  'monotonic-stack',
  'stack',
  'hashing',
  'prefix-sum',
  'linear-dp',
  'grid-string-dp',
  'cyclic-sort',
  'merge-intervals',
  'matrix',
  'bitwise-xor',
  'bit-manipulation',
  'tree-bfs',
  'tree-dfs',
  'graph-traversal',
  'topological-sort',
  'weighted-shortest-path',
  'union-find',
  'subsets',
  'top-k-elements',
  'two-heaps',
  'k-way-merge',
  'greedy',
  'knapsack-dp',
  'trie',
]

let byKey: Map<string, Trace> | null = null

function table(): Map<string, Trace> {
  if (!byKey) {
    const built = new Map<string, Trace>()
    for (const build of [...ARRAY_TRACES, ...GRAPH_TRACES]) {
      const t = build()
      if (built.has(t.pattern)) throw new Error(`two traces for pattern ${t.pattern}`)
      built.set(t.pattern, t)
    }
    byKey = built
  }
  return byKey
}

/** The trace for a pattern key, or undefined when the pattern has none. */
export function traceFor(patternKey: string): Trace | undefined {
  return table().get(patternKey)
}

/** Every trace, in TRACE_PATTERNS order. */
export function allTraces(): Trace[] {
  return TRACE_PATTERNS.flatMap((k) => {
    const t = traceFor(k)
    return t ? [t] : []
  })
}
