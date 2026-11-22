/** Source lines and real line numbers, rather than manually maintained example text. */
export function changedLines(before, after) {
  const a = before.trimEnd().split('\n'), b = after.trimEnd().split('\n');
  const dp = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  let i = 0, j = 0;
  const result = [];
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { i++; j++; continue; }
    const removed = [], added = [];
    while ((i < a.length || j < b.length) && !(i < a.length && j < b.length && a[i] === b[j])) {
      if (i < a.length && (j >= b.length || dp[i + 1][j] >= dp[i][j + 1])) { removed.push({ line: i + 1, text: a[i++] }); }
      else added.push({ line: j + 1, text: b[j++] });
    }
    for (let k = 0; k < Math.max(removed.length, added.length); k++) result.push({ before: removed[k] || null, after: added[k] || null });
  }
  return result;
}
