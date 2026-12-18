# Batch Window

A small, interactive playground for the **request batcher** that sits in front of an AI model server.

Prediction requests come in one at a time, but a GPU runs best when it works on many at once. A batcher
holds requests for a short while and groups them. It sends a batch when either:

1. **the batch is full** (it reached the max batch size), or
2. **the oldest request has waited too long** (it hit the max wait time).

Move the two sliders to see how the number of batches, the waiting time and the batch fullness change.
Save settings you like and compare them side by side in a sortable table.

Inspired by problems in GPU inference serving (the "dynamic batching" found in model servers).
This is an independent learning project and is not affiliated with any company.

**Live:** https://ssikder2.github.io/inference-batch-window/

## How to run it

Open `index.html` in any modern browser. That's it: no install, no build step, no network access.
(It uses plain `<script>` tags rather than ES modules on purpose, because browsers block module scripts on
pages opened straight from disk.)

## What you see

- **Timeline**: one lane per fake client app (chatbot, image tagger, search reranker). Each dot is a
  request, colored by the batch it ended up in. The *Waiting* lane shows how long each batch stayed open;
  the *GPU* lane shows when each batch actually ran.
- **Batches**: every batch with its requests, why it was sent (`full` or `timed out`), its made-up cost, and
  how long each request waited.
- **Compare settings**: saved runs with the number of batches, average and longest wait, average fullness
  and total GPU busy time. Click a column header to sort.

## How it works

```
 requests (sorted by arrival)
        │
        ▼
 ┌─────────────────────┐   full?  ──────────────►  close batch at this arrival time
 │ open batch          │
 │ [r1, r2, r3, ...]   │   oldest waited          close batch at
 └─────────────────────┘   >= max wait?  ──────►  r1.arrival + maxWait
        │
        ▼
 closed batches ──► single GPU (one batch at a time)
                    start = later of (batch closed, GPU free)
                    cost  = 20 ms + 2 ms × requests
                    wait per request = start − arrival
```

The logic is in two steps (`js/batcher.js`):

1. **`groupIntoBatches`** walks the requests in arrival order. Before adding a request it checks if the
   open batch's deadline (first request's arrival + max wait) has already passed; if so, it closes that
   batch as `timed out` at the deadline. Then it adds the request, and if the batch is now full it closes
   it as `full`. Anything left over at the end closes when its timer runs out.
2. **`runOnGpu`** runs the closed batches in order on one made-up GPU. A batch starts when it was closed,
   or later if the GPU is still busy with the previous batch. Each request's wait is the time from its
   arrival until its batch starts.

`js/metrics.js` then counts batches and works out averages and percentages.

### Files

| File | What it does |
| --- | --- |
| `index.html` | Page layout, sliders, footer |
| `style.css` | Layout and look; system fonts; phone layout under 860px |
| `js/data.js` | ~60 made-up requests: a burst, a quiet period, a second burst |
| `js/batcher.js` | The batching rules and the GPU timing (the core) |
| `js/metrics.js` | Summary numbers: counts, averages, percentages |
| `js/timeline.js` | Draws the timeline lanes |
| `js/batchList.js` | Draws the list of batches |
| `js/compareTable.js` | Sortable comparison table |
| `js/main.js` | Reads the sliders, runs everything, redraws |

## Design decisions and tradeoffs

- **The cost model is made up on purpose.** `20 ms per batch + 2 ms per request` is enough to show the
  real tradeoff: the fixed cost is shared, so bigger batches use the GPU better, but waiting to fill them
  adds delay. Real costs depend on the model, input sizes and hardware.
- **Wait includes time queued for the GPU.** If batches are formed faster than the GPU can run them, they
  pile up. Counting that time shows a real bottleneck: very small batches can make waits *worse* because
  the GPU spends most of its time on the fixed per-batch cost.
- **One GPU, one queue, no priorities.** Real servers have several model copies, priority levels and
  preferred batch sizes. Leaving them out keeps every line of the logic easy to follow.
- **Fixed sample data, not random.** The same traffic every time makes settings comparable and the
  behavior easy to explain. The burst triggers `full` batches; the quiet period triggers `timed out` ones.
- **Plain DOM instead of canvas or a chart library.** Positioned `<div>`s give hover tooltips for free and
  keep the code short. The timeline scrolls sideways instead of squeezing dots together.
- **Plain scripts instead of modules**, so double-clicking `index.html` works offline. The cost is a
  shared global scope, so each file uses distinct names.

## What I'd do next

- Several GPU workers, and per-client priority lanes.
- Let visitors change the traffic shape (burst size, quiet gap) or paste their own arrival times.
- Show a wait-time distribution (how many requests waited 0–10 ms, 10–20 ms, ...).
- An "auto-tune" button that tries a grid of settings and highlights the best one for a wait-time budget.
- Small unit tests for `groupIntoBatches` edge cases (max wait 0, batch size 1, deadline ties).

## Built with Claude Code

This project was built with [Claude Code](https://claude.com/claude-code) (AI-assisted) by Shams Sikder.
The design, code and text were written with AI help and reviewed by the author.
