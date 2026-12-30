/**
 * Stops calling a failing function for a while: after `maxFailures` failures in
 * a row, calls are skipped until `cooldownMs` has passed. The next call is then
 * a trial: a success closes the breaker, a failure starts a new cooldown.
 */
export function createCircuitBreaker({ cooldownMs, maxFailures = 3, now = Date.now }) {
  let failures = 0;
  let openUntil = 0;

  return {
    isOpen: () => now() < openUntil,
    async run(fn) {
      try {
        const result = await fn();
        failures = 0;
        return result;
      } catch (e) {
        failures++;
        if (failures >= maxFailures) openUntil = now() + cooldownMs;
        throw e;
      }
    },
  };
}

/**
 * Builds a signal handler that runs every step, even when one fails, then exits.
 * It exits after `timeoutMs` at the latest, or at once on a second signal.
 */
export function createShutdown({ steps, exit, timeoutMs = 5000, log = console }) {
  let started = false;

  const shutdown = async () => {
    if (started) return exit(1);
    started = true;
    log.log("Shutting down...");

    const closeAll = Promise.allSettled(
      steps.map(async (step) => {
        try { await step(); }
        catch (e) { log.error("shutdown step failed:", e?.message ?? e); }
      }),
    );
    let timer;
    const timeout = new Promise((resolve) => {
      timer = setTimeout(() => {
        log.error("Shutdown timed out, exiting anyway.");
        resolve();
      }, timeoutMs);
    });
    await Promise.race([closeAll, timeout]);
    clearTimeout(timer);
    exit(0);
  };
  shutdown.isStarted = () => started;
  return shutdown;
}
