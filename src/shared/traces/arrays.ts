// Trace tables for the array, pointer, list, stack, hashing, prefix-sum, DP,
// matrix and bit patterns. Each function runs the real algorithm on the
// example input and records one row per meaningful step as it goes.
import type { Trace, TraceColumn, TraceRow } from '../trace'

/* ------------------------------------------------------------------ formatting */

/** `[1, 3, 4]` */
export const list = (xs: readonly (string | number)[]): string => `[${xs.join(', ')}]`
/** `{a, b}` */
export const set = (xs: Iterable<string | number>): string => `{${[...xs].join(', ')}}`
/** `a:1 b:2`, or `{}` when empty. */
export const kv = (entries: readonly (readonly [string | number, string | number])[]): string =>
  entries.length ? entries.map(([k, v]) => `${k}:${v}`).join(' ') : '{}'
/** A number, with Infinity written as `inf`. */
export const num = (x: number): string => (Number.isFinite(x) ? String(x) : 'inf')

/** Collects rows for a fixed set of columns; every row must fill every column. */
export function recorder<K extends string>(cols: Record<K, string>) {
  const columns: TraceColumn[] = (Object.keys(cols) as K[]).map((key) => ({ key, label: cols[key] }))
  const rows: TraceRow[] = []
  const add = (values: Record<K, string>, note: string, line?: number, hit = false): void => {
    const row: TraceRow = { step: rows.length + 1, values: { ...values }, note }
    if (line !== undefined) row.line = line
    if (hit) row.hit = true
    rows.push(row)
  }
  return { columns, rows, add }
}

/* ------------------------------------------------------------------ two pointers */
function twoPointers(): Trace {
  const code = [
    'l, r = 0, len(nums) - 1',
    'while l < r:',
    '    s = nums[l] + nums[r]',
    '    if s == target: return [l, r]',
    '    if s < target: l += 1',
    '    else:          r -= 1',
  ]
  const nums = [1, 3, 4, 6, 8, 11, 15]
  const target = 14
  const t = recorder({ l: 'l', r: 'r', 'nums[l]': 'nums[l]', 'nums[r]': 'nums[r]', s: 's' })
  let l = 0
  let r = nums.length - 1
  const at = (s: string) => ({ l: String(l), r: String(r), 'nums[l]': String(nums[l]), 'nums[r]': String(nums[r]), s })
  t.add(at('-'), 'Start with one pointer at each end; the array is sorted, so the sum tells us which pointer to move.', 0)
  let found: [number, number] | null = null
  let sums = 0
  while (l < r) {
    const s = nums[l] + nums[r]
    sums++
    if (s === target) {
      t.add(at(String(s)), `${nums[l]} + ${nums[r]} = ${s} is the target, found after ${sums} sums with no nested loop.`, 3, true)
      found = [l, r]
      break
    }
    if (s < target) {
      t.add(at(String(s)), `${nums[l]} + ${nums[r]} = ${s} is too small, and ${nums[l]} with any smaller right value is smaller still, so move l right.`, 4)
      l++
    } else {
      t.add(at(String(s)), `${nums[l]} + ${nums[r]} = ${s} is too big, so ${nums[r]} cannot be in any pair and r moves left.`, 5)
      r--
    }
  }
  return {
    pattern: 'two-pointers',
    title: 'Two pointers',
    setup: `Sorted array, find a pair that sums to ${target}.`,
    input: [`nums = ${list(nums)}, target = ${target}`],
    code,
    columns: t.columns,
    rows: t.rows,
    result: found
      ? `Answer: indices ${list(found)} (${nums[found[0]]} + ${nums[found[1]]} = ${target}); each step rules out one element, so O(n) time and O(1) space.`
      : 'No pair sums to the target; each step rules out one element, so O(n).',
  }
}

/* ------------------------------------------------------------------ sliding window */
function slidingWindow(): Trace {
  const code = [
    'seen, l, best = set(), 0, 0',
    'for r, ch in enumerate(s):',
    '    while ch in seen:',
    '        seen.remove(s[l]); l += 1',
    '    seen.add(ch)',
    '    best = max(best, r - l + 1)',
  ]
  const s = 'abcabcbb'
  const t = recorder({ r: 'r', ch: 'ch', l: 'l', window: 'window', seen: 'seen', best: 'best' })
  const seen = new Set<string>()
  let l = 0
  let best = 0
  const at = (r: number, end: number) => ({
    r: r < 0 ? '-' : String(r),
    ch: r < 0 ? '-' : s[r],
    l: String(l),
    window: end >= l ? s.slice(l, end + 1) : '-',
    seen: set(seen),
    best: String(best),
  })
  t.add(at(-1, -1), 'The window is the stretch from l to r: grow r one character at a time and shrink from l only when the window holds a repeat.', 0)
  for (let r = 0; r < s.length; r++) {
    const ch = s[r]
    if (seen.has(ch)) {
      const dup = s.indexOf(ch, l)
      while (seen.has(ch)) {
        seen.delete(s[l])
        l++
      }
      t.add(at(r, r - 1), `'${ch}' is already in the window at index ${dup}, so drop characters from the left until it is gone and l moves to ${l}.`, 3)
    }
    seen.add(ch)
    best = Math.max(best, r - l + 1)
    t.add(at(r, r), `Add '${ch}': the window "${s.slice(l, r + 1)}" has length ${r - l + 1}, and the best so far is ${best}.`, 5)
  }
  const first = t.rows.find((row) => row.line === 5 && row.values.best === String(best))
  if (first) first.hit = true
  return {
    pattern: 'sliding-window',
    title: 'Sliding window',
    setup: `Longest substring without repeating characters in "${s}".`,
    code,
    columns: t.columns,
    rows: t.rows,
    result: `Answer: ${best} ("${first?.values.window ?? ''}"); each index enters the window once and leaves at most once, so the scan is O(n).`,
  }
}

/* ------------------------------------------------------------------ fast and slow */
function fastSlow(): Trace {
  const code = [
    'slow = fast = head',
    'while fast and fast.next:',
    '    slow = slow.next',
    '    fast = fast.next.next',
    '    if slow is fast: return True',
    'return False',
  ]
  const vals = [1, 2, 3, 4, 5, 6]
  const next: (number | null)[] = [1, 2, 3, 4, 5, 2]
  const name = (i: number | null) => (i === null ? 'null' : String(vals[i]))
  // Describe the list for the reader: follow next until a node repeats.
  const parts: string[] = []
  const visited = new Set<number>()
  let walk: number | null = 0
  while (walk !== null && !visited.has(walk)) {
    parts.push(String(vals[walk]))
    visited.add(walk)
    walk = next[walk]
  }
  const shape = `${parts.join(' -> ')} -> ${walk === null ? 'null' : `back to ${vals[walk]}`}`

  const t = recorder({ slow: 'slow', fast: 'fast', same: 'slow is fast' })
  let slow: number | null = 0
  let fast: number | null = 0
  t.add({ slow: name(slow), fast: name(fast), same: '-' }, 'Both pointers start at the head; slow moves one node per step and fast moves two.', 0)
  let met: number | null = null
  let steps = 0
  while (fast !== null && next[fast] !== null) {
    slow = slow === null ? null : next[slow]
    fast = next[next[fast] as number]
    steps++
    if (slow !== null && slow === fast) {
      met = slow
      t.add({ slow: name(slow), fast: name(fast), same: 'yes' }, `Both land on node ${vals[slow]}: inside a cycle fast gains one node per step on slow, so they must meet and a cycle is found.`, 4, true)
      break
    }
    t.add({ slow: name(slow), fast: name(fast), same: 'no' }, `Step ${steps}: slow moves to ${name(slow)} and fast jumps two to ${name(fast)}, which differ, so keep going.`, 3)
  }
  if (met === null) t.add({ slow: name(slow), fast: name(fast), same: 'no' }, 'fast reached the end of the list, so there is no cycle.', 5, true)
  return {
    pattern: 'fast-slow-pointers',
    title: 'Fast and slow pointers',
    setup: 'Does this linked list contain a cycle? (6 points back to 3)',
    input: [`List: ${shape}`],
    code,
    columns: t.columns,
    rows: t.rows,
    result:
      met === null
        ? 'Answer: False, no cycle; O(n) time and O(1) space.'
        : `Answer: True, the pointers meet at node ${vals[met]} after ${steps} steps; O(n) time and O(1) space.`,
  }
}

/* ------------------------------------------------------------------ list reversal */
function reversal(): Trace {
  const code = [
    'prev, curr = None, head',
    'while curr:',
    '    nxt = curr.next     # remember the rest',
    '    curr.next = prev    # flip the arrow',
    '    prev, curr = curr, nxt',
    'return prev',
  ]
  const vals = [1, 2, 3, 4, 5]
  const next: (number | null)[] = [1, 2, 3, 4, null]
  const name = (i: number | null) => (i === null ? 'null' : String(vals[i]))
  const links = () => vals.map((v, i) => `${v}->${name(next[i])}`).join(' ')
  const t = recorder({ prev: 'prev', curr: 'curr', nxt: 'nxt', links: 'links (node->next)' })
  let prev: number | null = null
  let curr: number | null = 0
  let nxt: number | null = null
  let nxtSet = false
  const at = () => ({ prev: name(prev), curr: name(curr), nxt: nxtSet ? name(nxt) : '-', links: links() })
  t.add(at(), 'Three names do the work: prev (already reversed), curr (the node being flipped) and nxt (the rest, saved before the link is broken).', 0)
  while (curr !== null) {
    nxt = next[curr]
    nxtSet = true
    const was = prev
    next[curr] = prev
    t.add(at(), `Save nxt = ${name(nxt)} before touching curr.next, then flip the arrow so node ${vals[curr]} points at ${name(was)}.`, 3)
    prev = curr
    curr = nxt
    if (curr === null) t.add(at(), `curr fell off the end, so prev (${name(prev)}) is the new head.`, 4, true)
    else t.add(at(), 'Slide forward: prev and curr each move one node.', 4)
  }
  const order: string[] = []
  for (let i = prev; i !== null; i = next[i]) order.push(String(vals[i]))
  return {
    pattern: 'inplace-linkedlist-reversal',
    title: 'In-place list reversal',
    setup: 'Reverse 1 -> 2 -> 3 -> 4 -> 5 without extra memory.',
    code,
    columns: t.columns,
    rows: t.rows,
    result: `Answer: ${order.join(' -> ')} -> null, made by flipping each arrow once: O(n) time and O(1) extra space.`,
  }
}

/* ------------------------------------------------------------------ binary search */
function binarySearch(): Trace {
  const code = [
    'lo, hi = 0, len(a) - 1',
    'while lo <= hi:',
    '    mid = (lo + hi) // 2',
    '    if a[mid] == x: return mid',
    '    if a[mid] < x: lo = mid + 1',
    '    else:          hi = mid - 1',
  ]
  const a = [2, 5, 8, 12, 16, 23, 38, 56, 72, 91]
  const x = 23
  const t = recorder({ lo: 'lo', hi: 'hi', mid: 'mid', 'a[mid]': 'a[mid]', range: 'a[lo..hi]' })
  let lo = 0
  let hi = a.length - 1
  let mid = -1
  const at = () => ({
    lo: String(lo),
    hi: String(hi),
    mid: mid < 0 ? '-' : String(mid),
    'a[mid]': mid < 0 ? '-' : String(a[mid]),
    range: list(a.slice(lo, hi + 1)),
  })
  t.add(at(), 'The answer is somewhere in a[lo..hi]; everything outside is ruled out.', 0)
  let probes = 0
  let found = -1
  while (lo <= hi) {
    mid = (lo + hi) >> 1
    probes++
    if (a[mid] === x) {
      found = mid
      t.add(at(), `Probe a[${mid}] = ${x}, the target, found after ${probes} probes where a linear scan would take ${mid + 1}.`, 3, true)
      break
    }
    t.add(at(), `Probe the middle: mid = (${lo} + ${hi}) // 2 = ${mid} and a[${mid}] = ${a[mid]}.`, 2)
    if (a[mid] < x) {
      lo = mid + 1
      t.add(at(), `${a[mid]} < ${x}, so the target is to the right: discard the left half and set lo = ${lo}.`, 4)
    } else {
      hi = mid - 1
      t.add(at(), `${a[mid]} > ${x}, so the target is to the left: discard the right half and set hi = ${hi}.`, 5)
    }
  }
  return {
    pattern: 'modified-binary-search',
    title: 'Binary search',
    setup: `Find ${x} in a sorted array. Each probe halves the search space.`,
    input: [`a = ${list(a)}, x = ${x}`],
    code,
    columns: t.columns,
    rows: t.rows,
    result:
      found >= 0
        ? `Answer: index ${found} (a[${found}] = ${x}); each probe halves the range, so O(log n): ${probes} probes instead of ${found + 1}.`
        : `Answer: ${x} is not in the array; each probe halves the range, so O(log n).`,
  }
}

/* ------------------------------------------------------------------ monotonic stack */
function monotonicStack(): Trace {
  const code = [
    'ans, st = [-1] * n, []',
    'for i, v in enumerate(a):',
    '    while st and a[st[-1]] < v:',
    '        ans[st.pop()] = v',
    '    st.append(i)',
  ]
  const a = [2, 1, 2, 4, 3]
  const ans = a.map(() => -1)
  const st: number[] = []
  const t = recorder({ i: 'i', v: 'v', st: 'st', 'a[st]': 'a[st]', ans: 'ans' })
  const at = (i: number) => ({
    i: i < 0 ? '-' : String(i),
    v: i < 0 ? '-' : String(a[i]),
    st: list(st),
    'a[st]': list(st.map((k) => a[k])),
    ans: list(ans),
  })
  t.add(at(-1), 'Every answer starts at -1; the stack holds indices still waiting for a bigger value to their right.', 0)
  for (let i = 0; i < a.length; i++) {
    const v = a[i]
    let popped = 0
    while (st.length && a[st[st.length - 1]] < v) {
      const k = st.pop() as number
      ans[k] = v
      popped++
      t.add(at(i), `${a[k]} on the stack is smaller than ${v}, so ${v} is its next greater value: pop index ${k} and set ans[${k}] = ${v}.`, 3)
    }
    st.push(i)
    const why =
      i === 0
        ? 'nothing to compare with yet'
        : popped
          ? 'every smaller value below it has been answered'
          : `${v} is not bigger than the top, so the values stay non-increasing from bottom to top, which is what makes it monotonic`
    t.add(at(i), `Push index ${i} (${v}): ${why}.`, 4, i === a.length - 1)
  }
  return {
    pattern: 'monotonic-stack',
    title: 'Monotonic stack',
    setup: 'For each value, find the next greater value to its right.',
    input: [`a = ${list(a)}`],
    code,
    columns: t.columns,
    rows: t.rows,
    result: `Answer: ${list(ans)}; indices left on the stack never found a bigger value and keep -1, and each index is pushed and popped at most once, so O(n).`,
  }
}

/* ------------------------------------------------------------------ stack (matching) */
function stackMatch(): Trace {
  const code = [
    "pairs = {')': '(', ']': '[', '}': '{'}",
    'st = []',
    'for ch in s:',
    '    if ch in pairs:',
    '        if not st or st.pop() != pairs[ch]: return False',
    '    else: st.append(ch)',
    'return not st',
  ]
  const s = '{[()]}'
  const pairs: Record<string, string> = { ')': '(', ']': '[', '}': '{' }
  const st: string[] = []
  const t = recorder({ i: 'i', ch: 'ch', popped: 'st.pop()', st: 'st' })
  let balanced = true
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]
    if (ch in pairs) {
      const top = st.pop()
      const ok = top === pairs[ch]
      const vals = { i: String(i), ch, popped: top ?? '-', st: list(st) }
      if (!ok) {
        balanced = false
        t.add(vals, `'${ch}' closes a bracket but the most recent opener is ${top ? `'${top}'` : 'missing'}, so the string is not balanced.`, 4, true)
        break
      }
      t.add(vals, `'${ch}' closes a bracket, and the most recent opener '${top}' matches it.`, 4)
    } else {
      st.push(ch)
      t.add({ i: String(i), ch, popped: '-', st: list(st) }, `'${ch}' opens a bracket, so push it: the last thing opened must be the first thing closed.`, 5)
    }
  }
  if (balanced) {
    balanced = st.length === 0
    t.add(
      { i: '-', ch: '-', popped: '-', st: list(st) },
      balanced ? 'The string is done and the stack is empty, so every opener was closed in the right order: balanced.' : 'Openers are left on the stack, so the string is not balanced.',
      6,
      true,
    )
  }
  return {
    pattern: 'stack',
    title: 'Stack: matching brackets',
    setup: `Is "${s}" balanced?`,
    code,
    columns: t.columns,
    rows: t.rows,
    result: `Answer: ${balanced ? 'True, balanced' : 'False, not balanced'}; one pass with a stack, O(n) time and O(n) space.`,
  }
}

/* ------------------------------------------------------------------ hashing */
function hashing(): Trace {
  const code = [
    'seen = {}',
    'for i, v in enumerate(nums):',
    '    if target - v in seen:',
    '        return [seen[target - v], i]',
    '    seen[v] = i',
  ]
  const nums = [3, 8, 2, 11, 5]
  const target = 13
  const seen = new Map<number, number>()
  const t = recorder({ i: 'i', v: 'v', need: 'target - v', seen: 'seen' })
  const map = () => kv([...seen.entries()])
  t.add({ i: '-', v: '-', need: '-', seen: map() }, 'A hash map answers "have I seen the number I need?" in O(1), so one pass is enough.', 0)
  let pair: [number, number] | null = null
  for (let i = 0; i < nums.length; i++) {
    const v = nums[i]
    const need = target - v
    const j = seen.get(need)
    if (j !== undefined) {
      pair = [j, i]
      t.add({ i: String(i), v: String(v), need: String(need), seen: map() }, `${v} needs ${need}, and ${need} is in seen at index ${j}, so the pair is indices ${j} and ${i}.`, 3, true)
      break
    }
    seen.set(v, i)
    t.add({ i: String(i), v: String(v), need: String(need), seen: map() }, `${v} needs ${need}, which is not in seen yet, so remember ${v} at index ${i} for later elements.`, 4)
  }
  return {
    pattern: 'hashing',
    title: 'Hash map: two sum',
    setup: `Unsorted array, find two numbers that add to ${target}.`,
    input: [`nums = ${list(nums)}, target = ${target}`, 'seen maps value:index.'],
    code,
    columns: t.columns,
    rows: t.rows,
    result: pair
      ? `Answer: indices ${list(pair)} (${nums[pair[0]]} + ${nums[pair[1]]} = ${target}); one pass with O(1) lookups, so O(n) time and O(n) space.`
      : 'No pair adds to the target; one pass, O(n).',
  }
}

/* ------------------------------------------------------------------ prefix sums */
function prefixSum(): Trace {
  const code = ['pre = [0]', 'for v in nums: pre.append(pre[-1] + v)', '# sum of nums[i..j] inclusive', 'return pre[j + 1] - pre[i]']
  const nums = [3, 1, 4, 1, 5, 9, 2, 6]
  const qi = 2
  const qj = 5
  const pre = [0]
  const t = recorder({ v: 'v', pre: 'pre', q: `pre[${qj + 1}] - pre[${qi}]` })
  t.add({ v: '-', pre: list(pre), q: '-' }, 'Build a running total once: pre[k] is the sum of the first k numbers.', 0)
  for (let k = 0; k < nums.length; k++) {
    pre.push(pre[k] + nums[k])
    t.add({ v: String(nums[k]), pre: list(pre), q: '-' }, `pre[${k + 1}] = pre[${k}] + nums[${k}] = ${pre[k]} + ${nums[k]} = ${pre[k + 1]}.`, 1)
  }
  const ans = pre[qj + 1] - pre[qi]
  t.add(
    { v: '-', pre: list(pre), q: `${pre[qj + 1]} - ${pre[qi]} = ${ans}` },
    `sum(nums[${qi}..${qj}]) is the total up to index ${qj} (pre[${qj + 1}] = ${pre[qj + 1]}) minus the total before index ${qi} (pre[${qi}] = ${pre[qi]}).`,
    3,
    true,
  )
  return {
    pattern: 'prefix-sum',
    title: 'Prefix sums',
    setup: `Answer sum(nums[${qi}..${qj}]) in O(1) after one pass.`,
    input: [`nums = ${list(nums)}`],
    code,
    columns: t.columns,
    rows: t.rows,
    result: `Answer: ${ans}; building pre is one O(n) pass, then any range costs one subtraction, O(1), however long it is.`,
  }
}

/* ------------------------------------------------------------------ linear dp */
function linearDp(): Trace {
  const code = [
    'dp = [0] + [inf] * amount',
    'for a in range(1, amount + 1):',
    '    for c in coins:',
    '        if c <= a: dp[a] = min(dp[a], dp[a - c] + 1)',
    'return dp[amount]',
  ]
  const coins = [1, 2, 5]
  const amount = 11
  const dp: number[] = [0]
  const via: number[] = [0]
  const t = recorder({ a: 'a', c: 'best coin', 'dp[a]': 'dp[a]', dp: 'dp[0..a]' })
  t.add({ a: '0', c: '-', 'dp[a]': '0', dp: list(dp.map(num)) }, 'dp[a] is the fewest coins that make a; dp[0] = 0 because zero coins make zero, and every later cell is built from earlier ones.', 0)
  for (let a = 1; a <= amount; a++) {
    let best = Infinity
    let coin = 0
    for (const c of coins) if (c <= a && dp[a - c] + 1 < best) {
      best = dp[a - c] + 1
      coin = c
    }
    dp[a] = best
    via[a] = coin
    t.add(
      { a: String(a), c: coin ? String(coin) : '-', 'dp[a]': num(best), dp: list(dp.map(num)) },
      coin
        ? `dp[${a}] = min over coins of dp[${a} - coin] + 1, and the best coin is ${coin}: dp[${a - coin}] + 1 = ${best}.`
        : `No coin fits, so dp[${a}] stays inf.`,
      3,
      a === amount,
    )
  }
  const combo: number[] = []
  for (let a = amount; a > 0 && via[a]; a -= via[a]) combo.push(via[a])
  return {
    pattern: 'linear-dp',
    title: 'Linear DP: coin change',
    setup: `Fewest coins from ${list(coins)} that make ${amount}.`,
    code,
    columns: t.columns,
    rows: t.rows,
    result: `Answer: ${num(dp[amount])} coins (${combo.join(' + ')}); the table does ${amount} x ${coins.length} = ${amount * coins.length} cheap lookups, O(amount x coins), instead of trying every combination.`,
  }
}

/* ------------------------------------------------------------------ 2D dp (LCS) */
function gridDp(): Trace {
  const code = [
    'dp = [[0] * (m + 1) for _ in range(n + 1)]',
    'for i in range(1, n + 1):',
    '    for j in range(1, m + 1):',
    '        if a[i-1] == b[j-1]:',
    '            dp[i][j] = dp[i-1][j-1] + 1',
    '        else:',
    '            dp[i][j] = max(dp[i-1][j], dp[i][j-1])',
  ]
  const a = 'ABCB'
  const b = 'BDCB'
  const n = a.length
  const m = b.length
  const dp = Array.from({ length: n + 1 }, () => Array<number>(m + 1).fill(0))
  const t = recorder({ i: 'i', 'a[i-1]': 'a[i-1]', match: 'matches b at j', row: `dp[i] (j = 0..${m})` })
  t.add({ i: '0', 'a[i-1]': '-', match: '-', row: list(dp[0]) }, 'Row 0 and column 0 are the empty prefix, so their LCS is 0; every other cell compares one letter of a with one letter of b.', 0)
  for (let i = 1; i <= n; i++) {
    const js: number[] = []
    for (let j = 1; j <= m; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1
        js.push(j)
      } else dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1])
    }
    const note = js.length
      ? `'${a[i - 1]}' matches b at j = ${js.join(', ')}, so those cells extend the diagonal (dp[i-1][j-1] + 1) and the rest take max(above, left).`
      : `'${a[i - 1]}' is not in "${b}", so every cell takes max(above, left).`
    t.add({ i: String(i), 'a[i-1]': a[i - 1], match: js.length ? list(js) : '-', row: list(dp[i]) }, note, js.length ? 4 : 6, i === n)
  }
  // Read the subsequence back from the table.
  const seq: string[] = []
  for (let i = n, j = m; i > 0 && j > 0; ) {
    if (a[i - 1] === b[j - 1]) {
      seq.unshift(a[i - 1])
      i--
      j--
    } else if (dp[i - 1][j] >= dp[i][j - 1]) i--
    else j--
  }
  return {
    pattern: 'grid-string-dp',
    title: 'Two-string DP: longest common subsequence',
    setup: `LCS of "${a}" and "${b}".`,
    input: [
      `a = "${a}" (rows i = 1..${n}), b = "${b}" (columns j = 1..${m}).`,
      'dp[i][j] = LCS of the first i letters of a and the first j of b; each row of the table lists j = 0..m.',
    ],
    code,
    columns: t.columns,
    rows: t.rows,
    result: `Answer: LCS length ${dp[n][m]} ("${seq.join('')}"), read from the bottom-right cell of the full table ${dp.map((r) => list(r)).join(' / ')}; O(n x m) time.`,
  }
}

/* ------------------------------------------------------------------ cyclic sort */
function cyclicSort(): Trace {
  const code = [
    'i = 0',
    'while i < len(nums):',
    '    j = nums[i] - 1          # where nums[i] belongs',
    '    if nums[i] != nums[j]: nums[i], nums[j] = nums[j], nums[i]',
    '    else: i += 1',
  ]
  const nums = [3, 1, 5, 4, 2]
  const input = [`nums = ${list(nums)}`]
  const t = recorder({ i: 'i', j: 'j', nums: 'nums' })
  const sorted = () => nums.every((v, k) => k === 0 || nums[k - 1] <= v)
  let i = 0
  let hitDone = false
  t.add({ i: '0', j: '-', nums: list(nums) }, 'Value v belongs at index v - 1: keep swapping the value at i to its home until the right value arrives, then advance.', 0)
  while (i < nums.length) {
    const j = nums[i] - 1
    if (nums[i] !== nums[j]) {
      const v = nums[i]
      ;[nums[i], nums[j]] = [nums[j], nums[i]]
      const hit = !hitDone && sorted()
      if (hit) hitDone = true
      t.add({ i: String(i), j: String(j), nums: list(nums) }, `nums[${i}] = ${v} belongs at index ${j}, so swap nums[${i}] and nums[${j}]; ${v} is home and i stays at ${i}.`, 3, hit)
    } else {
      t.add({ i: String(i), j: String(j), nums: list(nums) }, `nums[${i}] = ${nums[i]} is already home, so advance i to ${i + 1}.`, 4)
      i++
    }
  }
  return {
    pattern: 'cyclic-sort',
    title: 'Cyclic sort',
    setup: 'Numbers 1..5 in scrambled order: send each value home.',
    input,
    code,
    columns: t.columns,
    rows: t.rows,
    result: `Answer: ${list(nums)}, sorted in place with O(1) extra space; each swap sends one value home for good, so at most n swaps and O(n) time.`,
  }
}

/* ------------------------------------------------------------------ merge intervals */
function mergeIntervals(): Trace {
  const code = [
    'intervals.sort()',
    'out = [intervals[0]]',
    'for s, e in intervals[1:]:',
    '    if s <= out[-1][1]: out[-1][1] = max(out[-1][1], e)',
    '    else: out.append([s, e])',
  ]
  const iv: [number, number][] = [[1, 3], [2, 6], [8, 10], [9, 12], [15, 18]]
  iv.sort((x, y) => x[0] - y[0] || x[1] - y[1])
  const merged: [number, number][] = [[iv[0][0], iv[0][1]]]
  const outStr = () => list(merged.map((p) => list(p)))
  const t = recorder({ se: '[s, e]', test: 's <= out[-1][1]', out: 'out' })
  t.add({ se: '-', test: '-', out: outStr() }, 'After sorting by start, overlapping intervals are always neighbours, so start out with the first one and make one left-to-right pass.', 1)
  for (let i = 1; i < iv.length; i++) {
    const [s, e] = iv[i]
    const last = merged[merged.length - 1]
    const end = last[1]
    const hit = i === iv.length - 1
    if (s <= end) {
      last[1] = Math.max(end, e)
      t.add({ se: list([s, e]), test: `${s} <= ${end}: yes`, out: outStr() }, `[${s}, ${e}] starts inside [${last[0]}, ${end}], so they overlap: extend the end to max(${end}, ${e}) = ${last[1]}.`, 3, hit)
    } else {
      merged.push([s, e])
      t.add({ se: list([s, e]), test: `${s} <= ${end}: no`, out: outStr() }, `[${s}, ${e}] starts after ${end}, a gap, so close the last interval and start a new one.`, 4, hit)
    }
  }
  return {
    pattern: 'merge-intervals',
    title: 'Merge intervals',
    setup: 'Merge [1,3] [2,6] [8,10] [9,12] [15,18].',
    code,
    columns: t.columns,
    rows: t.rows,
    result: `Answer: ${outStr()}; sorting costs O(n log n) and the merge pass is O(n).`,
  }
}

/* ------------------------------------------------------------------ matrix spiral */
function matrix(): Trace {
  const code = [
    'top, bot, left, right = 0, m - 1, 0, n - 1',
    'while top <= bot and left <= right:',
    '    row top: left..right; top += 1',
    '    col right: top..bot; right -= 1',
    '    row bot: right..left; bot -= 1',
    '    col left: bot..top; left += 1',
  ]
  const R = 3
  const C = 4
  let top = 0
  let bot = R - 1
  let left = 0
  let right = C - 1
  const order: [number, number][] = []
  const t = recorder({ pass: 'pass', cells: 'cells visited', top: 'top', bot: 'bot', left: 'left', right: 'right' })
  const bounds = () => ({ top: String(top), bot: String(bot), left: String(left), right: String(right) })
  const fmt = (cs: [number, number][]) => (cs.length ? cs.map(([r, c]) => `(${r}, ${c})`).join(' ') : '-')
  let hitDone = false
  const record = (pass: string, cs: [number, number][], line: number, what: string, empty: string) => {
    order.push(...cs)
    const hit = !hitDone && order.length === R * C
    if (hit) hitDone = true
    const side = pass.split(' ')[1]
    const note = cs.length
      ? `${what} (${cs.length} cell${cs.length > 1 ? 's' : ''}, ${order.length} of ${R * C} so far), then ${side} moves in.`
      : `${empty}, so nothing is visited and ${side} moves in.`
    t.add({ pass, cells: fmt(cs), ...bounds() }, note, line, hit)
  }
  t.add({ pass: '-', cells: '-', ...bounds() }, 'Four boundaries (top, bot, left, right) close in as each side of the ring is walked.', 0)
  while (top <= bot && left <= right) {
    let cs: [number, number][] = []
    for (let c = left; c <= right; c++) cs.push([top, c])
    const rowTop = top
    top++
    record('row top', cs, 2, `Walk row ${rowTop} from column ${left} to ${right}`, `Row ${rowTop} has no columns left between left = ${left} and right = ${right}`)
    cs = []
    for (let r = top; r <= bot; r++) cs.push([r, right])
    const colRight = right
    right--
    record('col right', cs, 3, `Walk column ${colRight} down from row ${top} to ${bot}`, `Column ${colRight} has no rows left between top = ${top} and bot = ${bot}`)
    if (top <= bot) {
      cs = []
      for (let c = right; c >= left; c--) cs.push([bot, c])
      const rowBot = bot
      bot--
      record('row bot', cs, 4, `Walk row ${rowBot} back from column ${right} to ${left}`, `Row ${rowBot} has no columns left between left = ${left} and right = ${right}`)
    }
    if (left <= right) {
      cs = []
      for (let r = bot; r >= top; r--) cs.push([r, left])
      const colLeft = left
      left++
      record('col left', cs, 5, `Walk column ${colLeft} up from row ${bot} to ${top}`, `Column ${colLeft} has no rows left between top = ${top} and bot = ${bot}`)
    }
  }
  return {
    pattern: 'matrix',
    title: 'Matrix: spiral order',
    setup: `Walk a ${R} x ${C} grid in a spiral by shrinking four boundaries.`,
    input: [`The grid has m = ${R} rows and n = ${C} columns; cells are written (row, column).`],
    code,
    columns: t.columns,
    rows: t.rows,
    result: `Answer: ${order.length} cells in spiral order ${fmt(order)}; every cell is visited once, O(m x n).`,
  }
}

/* ------------------------------------------------------------------ xor */
function bitwiseXor(): Trace {
  const code = ['x = 0', 'for v in nums:', '    x ^= v', 'return x']
  const nums = [4, 1, 2, 1, 2]
  const bits = (v: number) => v.toString(2).padStart(3, '0')
  const t = recorder({ i: 'i', v: 'v', x: 'x', bin: 'x in binary' })
  let x = 0
  t.add({ i: '-', v: '-', x: '0', bin: bits(0) }, 'a ^ a = 0 and a ^ 0 = a, so XOR-ing every number together cancels the pairs and leaves the single one.', 0)
  for (let i = 0; i < nums.length; i++) {
    const before = x
    x ^= nums[i]
    t.add({ i: String(i), v: String(nums[i]), x: String(x), bin: bits(x) }, `x = ${before} ^ ${nums[i]} = ${x} (${bits(before)} ^ ${bits(nums[i])} = ${bits(x)}).`, 2, i === nums.length - 1)
  }
  return {
    pattern: 'bitwise-xor',
    title: 'XOR cancels pairs',
    setup: 'Every number appears twice except one. Find it in O(1) space.',
    input: [`nums = ${list(nums)}`],
    code,
    columns: t.columns,
    rows: t.rows,
    result: `Answer: ${x}; every pair cancels and the single number survives, in O(n) time and O(1) space.`,
  }
}

/* ------------------------------------------------------------------ bit tricks */
function bitTricks(): Trace {
  const code = ['count = 0', 'while n:', '    n &= n - 1', '    count += 1', 'return count']
  const start = 0b101100
  const bits = (v: number) => v.toString(2).padStart(6, '0')
  const t = recorder({ n: 'n', bin: 'n (binary)', nm1: 'n - 1', and: 'n & (n - 1)', count: 'count' })
  let n = start
  let count = 0
  t.add({ n: String(n), bin: bits(n), nm1: '-', and: '-', count: '0' }, `n = ${n} = ${bits(n)} in binary; count its 1 bits.`, 0)
  while (n) {
    const next = n & (n - 1)
    const low = Math.log2(n & -n)
    const before = n
    n = next
    count++
    t.add(
      { n: String(before), bin: bits(before), nm1: bits(before - 1), and: bits(next), count: String(count) },
      `n - 1 flips the lowest 1 (bit ${low}) and the zeros below it, so n & (n - 1) clears exactly that bit and count becomes ${count}.`,
      2,
    )
  }
  t.add({ n: '0', bin: bits(0), nm1: '-', and: '-', count: String(count) }, `n reached 0 after ${count} rounds, one per 1 bit.`, 4, true)
  return {
    pattern: 'bit-manipulation',
    title: 'Count set bits: n & (n - 1)',
    setup: 'n & (n - 1) clears the lowest set bit, so the loop runs once per 1.',
    input: [`n = ${start} (${bits(start)} in binary)`],
    code,
    columns: t.columns,
    rows: t.rows,
    result: `Answer: ${count} set bits; the cost is the number of 1 bits, not the number of bits.`,
  }
}

export const ARRAY_TRACES: (() => Trace)[] = [
  twoPointers,
  slidingWindow,
  fastSlow,
  reversal,
  binarySearch,
  monotonicStack,
  stackMatch,
  hashing,
  prefixSum,
  linearDp,
  gridDp,
  cyclicSort,
  mergeIntervals,
  matrix,
  bitwiseXor,
  bitTricks,
]
