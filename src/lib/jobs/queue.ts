/**
 * BullMQ job enqueue stubs.
 * Real Redis wiring activates when REDIS_URL is set; otherwise jobs are logged.
 */

type JobName = "po-notify" | "claim-document" | "pricelist-expiry-scan";

export type PoNotifyPayload = {
  tenantId: string;
  purchaseOrderId: string;
  principalPhone?: string | null;
  poNumber: string;
};

export type ClaimDocumentPayload = {
  tenantId: string;
  claimId: string;
};

async function getQueue() {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) return null;
  const { Queue } = await import("bullmq");
  const { default: IORedis } = await import("ioredis");
  const connection = new IORedis(redisUrl, { maxRetriesPerRequest: null });
  return new Queue("purchase-jobs", { connection });
}

export async function enqueueJob(
  name: JobName,
  data: PoNotifyPayload | ClaimDocumentPayload | { tenantId: string }
): Promise<{ queued: boolean; jobId?: string }> {
  const queue = await getQueue();
  if (!queue) {
    console.info(`[jobs] AUTH stub — would enqueue ${name}`, data);
    return { queued: false };
  }
  const job = await queue.add(name, data, {
    attempts: 3,
    backoff: { type: "exponential", delay: 2000 },
    removeOnComplete: 100,
  });
  return { queued: true, jobId: job.id };
}

export async function enqueuePoNotify(payload: PoNotifyPayload) {
  return enqueueJob("po-notify", payload);
}

export async function enqueueClaimDocument(payload: ClaimDocumentPayload) {
  return enqueueJob("claim-document", payload);
}

export async function enqueuePricelistExpiryScan(tenantId: string) {
  return enqueueJob("pricelist-expiry-scan", { tenantId });
}
