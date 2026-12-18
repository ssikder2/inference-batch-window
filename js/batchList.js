// Lists every batch: its requests, why it was sent, and how long each request waited.

// Uses batchColor (timeline.js) and the cost constants (batcher.js).

function renderBatchList(listEl, batches) {
  listEl.innerHTML = batches.map(renderBatch).join('');
}

function renderBatch(batch) {
  const reasonClass = batch.reason === 'full' ? 'badge-full' : 'badge-timeout';
  const gpuNote = batch.queuedForGpuMs > 0
    ? ` · waited ${batch.queuedForGpuMs} ms for the GPU`
    : '';

  const chips = batch.requests
    .map((request) => `<span class="chip">${request.id} <b>${request.waitMs} ms</b></span>`)
    .join('');

  return `
    <li class="batch" style="border-left-color: ${batchColor(batch.number)}">
      <div class="batch-head">
        <strong>Batch ${batch.number}</strong>
        <span class="badge ${reasonClass}">${batch.reason}</span>
        <span class="muted">${batch.size} requests · ${Math.round(batch.fullnessPct)}% full</span>
      </div>
      <div class="muted small">
        Sent at ${batch.closedAtMs} ms · ran ${batch.startMs}–${batch.endMs} ms
        (${COST_PER_BATCH_MS} + ${COST_PER_REQUEST_MS} × ${batch.size} = ${batch.costMs} ms)${gpuNote}
      </div>
      <div class="chips">${chips}</div>
    </li>`;
}
