import { type Firestore, writeBatch, type WriteBatch } from 'firebase/firestore';

/** Firestore takes at most 500 writes in one commit. */
export const MAX_BATCH_WRITES = 500;

/** One write, waiting for the batch it lands in. */
export type BatchWrite = (batch: WriteBatch) => void;

/**
 * Commits writes in as many batches as they need, one after another, so a list longer than one
 * commit allows still goes in. Each batch is atomic on its own, not the whole list: a caller that
 * can be cut off halfway must be able to pick up where it stopped.
 */
export async function commitInBatches(
  db: Firestore,
  writes: readonly BatchWrite[],
  size = MAX_BATCH_WRITES,
): Promise<void> {
  for (let start = 0; start < writes.length; start += size) {
    const batch = writeBatch(db);
    writes.slice(start, start + size).forEach((write) => write(batch));
    await batch.commit();
  }
}
