// The comparison table of saved settings. Clicking a column header sorts by it;
// clicking the same header again flips the order.

// Uses round1 from metrics.js.

const COLUMNS = [
  { key: 'maxBatchSize', label: 'Max size' },
  { key: 'maxWaitMs', label: 'Max wait (ms)' },
  { key: 'batchCount', label: 'Batches' },
  { key: 'avgWaitMs', label: 'Avg wait (ms)' },
  { key: 'longestWaitMs', label: 'Longest wait (ms)' },
  { key: 'avgFullnessPct', label: 'Avg fullness' },
  { key: 'gpuBusyMs', label: 'GPU busy (ms)' },
];

function sortRuns(runs, sortKey, ascending) {
  const sorted = [...runs];
  sorted.sort((a, b) => (ascending ? a[sortKey] - b[sortKey] : b[sortKey] - a[sortKey]));
  return sorted;
}

function formatCell(run, key) {
  if (key === 'avgFullnessPct') return `${Math.round(run[key])}%`;
  return round1(run[key]);
}

function renderCompareTable(tableEl, runs, sortKey, ascending, currentRunId) {
  const arrow = ascending ? '▲' : '▼';
  const headerCells = COLUMNS.map((column) => {
    const mark = column.key === sortKey ? ` ${arrow}` : '';
    return `<th><button type="button" data-sort-key="${column.key}">${column.label}${mark}</button></th>`;
  }).join('');

  const rows = sortRuns(runs, sortKey, ascending).map((run) => {
    const cells = COLUMNS.map((column) => `<td>${formatCell(run, column.key)}</td>`).join('');
    const rowClass = run.id === currentRunId ? ' class="current"' : '';
    return `<tr${rowClass}>${cells}</tr>`;
  }).join('');

  const emptyRow = `<tr><td colspan="${COLUMNS.length}" class="muted">No saved settings yet.</td></tr>`;
  tableEl.innerHTML = `<thead><tr>${headerCells}</tr></thead><tbody>${rows || emptyRow}</tbody>`;
}
