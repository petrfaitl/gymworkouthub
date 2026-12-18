export function progressInfo(done, total) {
  const safeTotal = Math.max(0, Math.trunc(Number(total) || 0));
  const safeDone = Math.min(Math.max(0, Math.trunc(Number(done) || 0)), safeTotal);
  return {
    done: safeDone,
    total: safeTotal,
    percent: safeTotal === 0 ? 0 : Math.round((safeDone / safeTotal) * 100),
    complete: safeTotal > 0 && safeDone === safeTotal,
    text: `${safeDone}/${safeTotal} done`,
  };
}
