// Draws the timeline: one lane per client app with a dot per request,
// a "Waiting" lane showing how long each batch stayed open, and a "GPU" lane
// showing when each batch actually ran. Built from plain positioned <div>s.

const PX_PER_MS = 2; // horizontal scale: 1 ms = 2 pixels
const TICK_EVERY_MS = 100;

// Each batch gets its own color by stepping around the color wheel.
function batchColor(batchNumber) {
  const hue = (batchNumber * 47) % 360;
  return `hsl(${hue} 62% 48%)`;
}

function makeDiv(className, leftMs, widthMs) {
  const div = document.createElement('div');
  div.className = className;
  div.style.left = `${leftMs * PX_PER_MS}px`;
  if (widthMs !== undefined) {
    div.style.width = `${Math.max(widthMs * PX_PER_MS, 2)}px`;
  }
  return div;
}

function renderTimeline(labelsEl, trackEl, batches, clients) {
  const lastEndMs = batches.length ? batches[batches.length - 1].endMs : 0;
  const totalMs = lastEndMs + 40;

  // Left column labels (fixed, not scrolling).
  const laneNames = [...clients.map((client) => client.name), 'Waiting', 'GPU', 'ms'];
  labelsEl.innerHTML = laneNames.map((name) => `<div class="lane-label">${name}</div>`).join('');

  trackEl.innerHTML = '';
  trackEl.style.width = `${totalMs * PX_PER_MS}px`;

  // One lane per client, one dot per request.
  clients.forEach((client) => {
    const lane = document.createElement('div');
    lane.className = 'lane';
    for (const batch of batches) {
      for (const request of batch.requests) {
        if (request.clientId !== client.id) continue;
        const dot = makeDiv('dot', request.arrivalMs);
        dot.style.background = batchColor(batch.number);
        dot.title = `${request.id}: arrived ${request.arrivalMs} ms, waited ${request.waitMs} ms (batch ${batch.number})`;
        lane.appendChild(dot);
      }
    }
    trackEl.appendChild(lane);
  });

  // Waiting lane: from first arrival until the batch was closed.
  const waitLane = document.createElement('div');
  waitLane.className = 'lane';
  for (const batch of batches) {
    const bar = makeDiv('bar bar-wait', batch.openedAtMs, batch.closedAtMs - batch.openedAtMs);
    bar.style.background = batchColor(batch.number);
    bar.title = `Batch ${batch.number}: open ${batch.openedAtMs}–${batch.closedAtMs} ms, closed because ${batch.reason}`;
    waitLane.appendChild(bar);
  }
  trackEl.appendChild(waitLane);

  // GPU lane: when each batch was running.
  const gpuLane = document.createElement('div');
  gpuLane.className = 'lane';
  for (const batch of batches) {
    const bar = makeDiv('bar bar-gpu', batch.startMs, batch.costMs);
    bar.style.background = batchColor(batch.number);
    bar.textContent = batch.number;
    bar.title = `Batch ${batch.number}: ran ${batch.startMs}–${batch.endMs} ms (${batch.size} requests)`;
    gpuLane.appendChild(bar);
  }
  trackEl.appendChild(gpuLane);

  // Time axis with a tick every 100 ms.
  const axis = document.createElement('div');
  axis.className = 'lane axis';
  for (let ms = 0; ms <= totalMs; ms += TICK_EVERY_MS) {
    const tick = makeDiv('tick', ms);
    tick.textContent = ms;
    axis.appendChild(tick);
  }
  trackEl.appendChild(axis);
}
