// Wires the page together: reads the sliders, runs the batcher, and redraws.
// Loaded last; the other scripts (see index.html) define the functions used here.

const requests = buildSampleRequests();

const state = {
  settings: { maxBatchSize: 8, maxWaitMs: 50 },
  savedRuns: [],
  sortKey: 'avgWaitMs',
  sortAscending: true,
};

const elements = {
  sizeSlider: document.getElementById('max-batch-size'),
  sizeValue: document.getElementById('max-batch-size-value'),
  waitSlider: document.getElementById('max-wait'),
  waitValue: document.getElementById('max-wait-value'),
  saveButton: document.getElementById('save-run'),
  clearButton: document.getElementById('clear-runs'),
  stats: document.getElementById('stats'),
  timelineLabels: document.getElementById('timeline-labels'),
  timelineTrack: document.getElementById('timeline-track'),
  batchList: document.getElementById('batch-list'),
  compareTable: document.getElementById('compare-table'),
  requestCount: document.getElementById('request-count'),
};

// An id that is the same for the same pair of settings, so saving twice
// replaces the old row instead of adding a duplicate.
function runId(settings) {
  return `${settings.maxBatchSize}-${settings.maxWaitMs}`;
}

function renderStats(summary) {
  const cards = [
    ['Batches', summary.batchCount, `${summary.fullCount} full · ${summary.timedOutCount} timed out`],
    ['Average wait', `${round1(summary.avgWaitMs)} ms`, 'arrival → GPU start'],
    ['Longest wait', `${summary.longestWaitMs} ms`, 'worst single request'],
    ['Avg fullness', `${Math.round(summary.avgFullnessPct)}%`, 'of max batch size'],
    ['GPU busy', `${summary.gpuBusyMs} ms`, `all done at ${summary.finishedAtMs} ms`],
  ];
  elements.stats.innerHTML = cards.map(([label, value, note]) => `
    <div class="stat">
      <div class="stat-label">${label}</div>
      <div class="stat-value">${value}</div>
      <div class="stat-note">${note}</div>
    </div>`).join('');
}

function renderTable() {
  renderCompareTable(
    elements.compareTable,
    state.savedRuns,
    state.sortKey,
    state.sortAscending,
    runId(state.settings),
  );
}

function update() {
  elements.sizeValue.textContent = state.settings.maxBatchSize;
  elements.waitValue.textContent = `${state.settings.maxWaitMs} ms`;

  const batches = simulate(requests, state.settings);
  const summary = summarize(batches);

  renderStats(summary);
  renderTimeline(elements.timelineLabels, elements.timelineTrack, batches, CLIENTS);
  renderBatchList(elements.batchList, batches);
  renderTable();
  return summary;
}

function saveCurrentRun() {
  const summary = summarize(simulate(requests, state.settings));
  const run = { id: runId(state.settings), ...state.settings, ...summary };
  state.savedRuns = state.savedRuns.filter((saved) => saved.id !== run.id);
  state.savedRuns.push(run);
  renderTable();
}

elements.sizeSlider.addEventListener('input', () => {
  state.settings.maxBatchSize = Number(elements.sizeSlider.value);
  update();
});

elements.waitSlider.addEventListener('input', () => {
  state.settings.maxWaitMs = Number(elements.waitSlider.value);
  update();
});

elements.saveButton.addEventListener('click', saveCurrentRun);

elements.clearButton.addEventListener('click', () => {
  state.savedRuns = [];
  renderTable();
});

// Header clicks: sort by that column, or flip the order if already sorted by it.
elements.compareTable.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-sort-key]');
  if (!button) return;
  const key = button.dataset.sortKey;
  if (key === state.sortKey) {
    state.sortAscending = !state.sortAscending;
  } else {
    state.sortKey = key;
    state.sortAscending = true;
  }
  renderTable();
});

// Start-up: show the default settings and save a few examples to compare.
elements.requestCount.textContent = requests.length;
elements.sizeSlider.value = state.settings.maxBatchSize;
elements.waitSlider.value = state.settings.maxWaitMs;

const exampleSettings = [
  { maxBatchSize: 1, maxWaitMs: 0 },
  { maxBatchSize: 16, maxWaitMs: 100 },
  { maxBatchSize: 8, maxWaitMs: 50 },
];
for (const example of exampleSettings) {
  state.settings = { ...example };
  saveCurrentRun();
}
update();
