// The request batcher: the core logic of the project.
//
// Step 1 (groupIntoBatches): walk through requests in arrival order and decide
// when to close each batch. A batch closes when
//   - it reaches maxBatchSize requests          -> reason "full"
//   - its oldest request has waited maxWaitMs   -> reason "timed out"
//
// Step 2 (runOnGpu): send the closed batches to a single, made-up GPU that runs
// one batch at a time. If the GPU is still busy, the batch waits its turn.
//
// Edge case: a request arriving exactly at the deadline goes into the next batch.

// Made-up cost model: a fixed price per batch plus a small price per request.
// This is why batching helps: the fixed 20 ms is shared by every request.
const COST_PER_BATCH_MS = 20;
const COST_PER_REQUEST_MS = 2;

function batchCostMs(size) {
  return COST_PER_BATCH_MS + COST_PER_REQUEST_MS * size;
}

// Groups requests (sorted by arrivalMs) into batches.
// Returns [{ requests, closedAtMs, reason }].
function groupIntoBatches(requests, maxBatchSize, maxWaitMs) {
  const groups = [];
  let openBatch = [];

  function closeBatch(closedAtMs, reason) {
    groups.push({ requests: openBatch, closedAtMs, reason });
    openBatch = [];
  }

  for (const request of requests) {
    // Before adding this request, check if the open batch's timer ran out.
    // The deadline is set by the oldest (first) request in the batch.
    if (openBatch.length > 0) {
      const deadlineMs = openBatch[0].arrivalMs + maxWaitMs;
      if (request.arrivalMs >= deadlineMs) {
        closeBatch(deadlineMs, 'timed out');
      }
    }

    openBatch.push(request);

    // A full batch is sent right away, at the moment the last request arrives.
    if (openBatch.length === maxBatchSize) {
      closeBatch(request.arrivalMs, 'full');
    }
  }

  // Whatever is left at the end is sent when its timer runs out.
  if (openBatch.length > 0) {
    closeBatch(openBatch[0].arrivalMs + maxWaitMs, 'timed out');
  }
  return groups;
}

// Runs closed batches one after another on a single GPU.
// Adds start/end times, cost, and how long each request waited.
function runOnGpu(groups, maxBatchSize) {
  let gpuFreeAtMs = 0;

  return groups.map((group, index) => {
    // A batch starts when it is closed, or later if the GPU is still busy.
    const startMs = Math.max(group.closedAtMs, gpuFreeAtMs);
    const costMs = batchCostMs(group.requests.length);
    const endMs = startMs + costMs;
    gpuFreeAtMs = endMs;

    // Wait = time from arrival until the GPU starts working on the request.
    const requests = group.requests.map((request) => ({
      ...request,
      waitMs: startMs - request.arrivalMs,
    }));

    return {
      number: index + 1,
      reason: group.reason,
      size: requests.length,
      fullnessPct: (requests.length / maxBatchSize) * 100,
      openedAtMs: requests[0].arrivalMs,
      closedAtMs: group.closedAtMs,
      queuedForGpuMs: startMs - group.closedAtMs,
      startMs,
      costMs,
      endMs,
      requests,
    };
  });
}

// Convenience wrapper: settings in, finished batches out.
function simulate(requests, settings) {
  const groups = groupIntoBatches(requests, settings.maxBatchSize, settings.maxWaitMs);
  return runOnGpu(groups, settings.maxBatchSize);
}
