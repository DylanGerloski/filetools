/**
 * Lines two lists up: which items stayed, which were taken out, which were put
 * in. Shared by the text and the CSV comparison.
 *
 * Small lists are compared in full, every item against every other. For long
 * ones that grid gets too big, so they go through Myers' method (the one git
 * uses), whose work grows with the number of differences and not with length.
 */

/** Up to this many comparisons, the full grid. */
export const MAX_GRID_CELLS = 9_000_000;
/** Lists with more differences than this are too different to line up. */
export const MAX_EDITS = 4000;

/**
 * @param {string[]} a
 * @param {string[]} b
 * @returns {Array<{type:'equal'|'delete'|'insert', ai?:number, bj?:number}> | null}
 *   null when the two are too long and too different.
 */
export function diffSequences(a, b) {
  // Two versions of a file usually agree at the top and at the bottom.
  let top = 0;
  while (top < a.length && top < b.length && a[top] === b[top]) top += 1;
  let endA = a.length;
  let endB = b.length;
  while (endA > top && endB > top && a[endA - 1] === b[endB - 1]) { endA -= 1; endB -= 1; }

  // Comparing numbers is quicker than comparing long lines again and again.
  const numbers = new Map();
  const number = (item) => {
    if (!numbers.has(item)) numbers.set(item, numbers.size);
    return numbers.get(item);
  };
  const midA = Int32Array.from(a.slice(top, endA), number);
  const midB = Int32Array.from(b.slice(top, endB), number);
  const middle = midA.length * midB.length <= MAX_GRID_CELLS ? fullGrid(midA, midB) : myers(midA, midB);
  if (!middle) return null;

  const ops = [];
  for (let k = 0; k < top; k += 1) ops.push({ type: 'equal', ai: k, bj: k });
  for (const op of middle) {
    const moved = { type: op.type };
    if (op.ai !== undefined) moved.ai = op.ai + top;
    if (op.bj !== undefined) moved.bj = op.bj + top;
    ops.push(moved);
  }
  for (let k = 0; endA + k < a.length; k += 1) ops.push({ type: 'equal', ai: endA + k, bj: endB + k });
  return ops;
}

function fullGrid(a, b) {
  const n = a.length;
  const m = b.length;
  const width = m + 1;
  const same = new Int32Array((n + 1) * width); // the most items that can match from here on
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      const at = i * width + j;
      same[at] = a[i] === b[j] ? same[at + width + 1] + 1 : Math.max(same[at + width], same[at + 1]);
    }
  }
  const ops = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      ops.push({ type: 'equal', ai: i, bj: j });
      i += 1;
      j += 1;
    } else if (same[(i + 1) * width + j] >= same[i * width + j + 1]) {
      ops.push({ type: 'delete', ai: i });
      i += 1;
    } else {
      ops.push({ type: 'insert', bj: j });
      j += 1;
    }
  }
  for (; i < n; i += 1) ops.push({ type: 'delete', ai: i });
  for (; j < m; j += 1) ops.push({ type: 'insert', bj: j });
  return ops;
}

/** E. W. Myers, "An O(ND) Difference Algorithm and Its Variations", 1986. */
function myers(a, b) {
  const n = a.length;
  const m = b.length;
  const most = Math.min(n + m, MAX_EDITS);
  const mid = most + 1;
  // reach[mid + k]: how far into a the best path on diagonal k has come.
  const reach = new Int32Array(2 * most + 3);
  const history = [];
  for (let edits = 0; edits <= most; edits += 1) {
    history.push(reach.slice(mid - edits - 1, mid + edits + 2));
    for (let k = -edits; k <= edits; k += 2) {
      let x = k === -edits || (k !== edits && reach[mid + k - 1] < reach[mid + k + 1]) ? reach[mid + k + 1] : reach[mid + k - 1] + 1;
      while (x < n && x - k < m && a[x] === b[x - k]) x += 1;
      reach[mid + k] = x;
      if (x >= n && x - k >= m) return walkBack(history, n, m);
    }
  }
  return null;
}

function walkBack(history, n, m) {
  const ops = [];
  let x = n;
  let y = m;
  for (let edits = history.length - 1; edits > 0; edits -= 1) {
    const before = history[edits];
    const at = (k) => before[k + edits + 1];
    const k = x - y;
    const inserted = k === -edits || (k !== edits && at(k - 1) < at(k + 1));
    const fromX = inserted ? at(k + 1) : at(k - 1);
    const fromY = fromX - (inserted ? k + 1 : k - 1);
    while (x > fromX && y > fromY) { x -= 1; y -= 1; ops.push({ type: 'equal', ai: x, bj: y }); }
    if (inserted) { y -= 1; ops.push({ type: 'insert', bj: y }); } else { x -= 1; ops.push({ type: 'delete', ai: x }); }
  }
  while (x > 0) { x -= 1; y -= 1; ops.push({ type: 'equal', ai: x, bj: y }); }
  return ops.reverse();
}
