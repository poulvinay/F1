/* Shared OpenF1 transport: bounded concurrency and gentle request pacing. */
(() => {
  const MAX_ACTIVE = 6;
  const START_GAP_MS = 140;
  let active = 0;
  let lastStart = 0;
  const queue = [];

  function drain() {
    if (active >= MAX_ACTIVE || !queue.length) return;
    const wait = Math.max(0, START_GAP_MS - (Date.now() - lastStart));
    if (wait) {
      if (!drain.timer) drain.timer = setTimeout(() => { drain.timer = 0; drain(); }, wait);
      return;
    }
    const task = queue.shift();
    active++;
    lastStart = Date.now();
    Promise.resolve().then(task.run).then(task.resolve, task.reject).finally(() => {
      active--;
      drain();
    });
    drain();
  }

  function fetch(url, options) {
    return new Promise((resolve, reject) => {
      queue.push({run: () => window.fetch(url, options), resolve, reject});
      drain();
    });
  }

  window.OpenF1 = Object.freeze({fetch});
})();
