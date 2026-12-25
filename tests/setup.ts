import { afterEach } from 'vitest';

/**
 * Yields a macrotask after every test: back-to-back synchronous tests (simulations, proofs) never let the worker read
 * its RPC replies, and a file that runs past 60 s aborts the run with `Timeout calling "onTaskUpdate"` though every
 * test passed. The real timer is kept here, so a test's fake timers cannot hold it.
 */
const realSetTimeout = globalThis.setTimeout;
afterEach(() => new Promise<void>((resolve) => void realSetTimeout(resolve, 0)));
