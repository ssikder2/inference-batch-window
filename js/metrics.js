// Simple summary numbers for one run of the batcher.
// Only counting, sums, averages and percentages.

function summarize(batches) {
  const allWaits = [];
  for (const batch of batches) {
    for (const request of batch.requests) {
      allWaits.push(request.waitMs);
    }
  }

  const totalWaitMs = allWaits.reduce((sum, wait) => sum + wait, 0);
  const totalFullness = batches.reduce((sum, batch) => sum + batch.fullnessPct, 0);
  const gpuBusyMs = batches.reduce((sum, batch) => sum + batch.costMs, 0);

  return {
    batchCount: batches.length,
    fullCount: batches.filter((batch) => batch.reason === 'full').length,
    timedOutCount: batches.filter((batch) => batch.reason === 'timed out').length,
    avgWaitMs: average(totalWaitMs, allWaits.length),
    longestWaitMs: allWaits.length ? Math.max(...allWaits) : 0,
    avgFullnessPct: average(totalFullness, batches.length),
    gpuBusyMs,
    finishedAtMs: batches.length ? batches[batches.length - 1].endMs : 0,
  };
}

function average(total, count) {
  return count === 0 ? 0 : total / count;
}

// Rounds to one decimal place for display.
function round1(value) {
  return Math.round(value * 10) / 10;
}
