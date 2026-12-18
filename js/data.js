// Made-up sample traffic for the playground.
// About 60 prediction requests from three fake client apps. The traffic has
// three phases: a busy burst, a quiet period, then a second smaller burst.
// Bursts fill batches quickly ("full"); the quiet period leaves lone requests
// that have to wait until the timer runs out ("timed out").

const CLIENTS = [
  { id: 'chat', name: 'Chatbot' },
  { id: 'tagger', name: 'Image tagger' },
  { id: 'rerank', name: 'Search reranker' },
];

// Which client sends each request, repeated in this order.
const CLIENT_PATTERN = ['chat', 'tagger', 'chat', 'rerank', 'tagger', 'chat', 'rerank'];

// Each phase has a number of requests and a list of gaps (in ms) between
// arrivals. The gaps are reused in a loop so the data is fixed, not random.
const PHASES = [
  { label: 'Burst', count: 30, gapsMs: [3, 5, 2, 6, 4] },
  { label: 'Quiet', count: 12, gapsMs: [55, 80, 62, 95, 70] },
  { label: 'Second burst', count: 18, gapsMs: [3, 5, 7, 4] },
];

// Returns the list of requests, sorted by arrival time.
function buildSampleRequests() {
  const requests = [];
  let clockMs = 0;

  for (const phase of PHASES) {
    for (let i = 0; i < phase.count; i++) {
      clockMs += phase.gapsMs[i % phase.gapsMs.length];
      const clientId = CLIENT_PATTERN[requests.length % CLIENT_PATTERN.length];
      requests.push({
        id: `${clientId}-${requests.length + 1}`,
        clientId,
        arrivalMs: clockMs,
        phase: phase.label,
      });
    }
  }
  return requests;
}
