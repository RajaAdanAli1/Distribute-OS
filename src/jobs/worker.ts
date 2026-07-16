/**
 * Optional BullMQ worker process.
 * Run: npx tsx src/jobs/worker.ts (requires REDIS_URL)
 */
import { flagExpiringPriceLists } from "@/lib/purchase/price";

async function main() {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) {
    console.error("REDIS_URL not set — worker idle. Jobs stay stubbed in API routes.");
    return;
  }

  const { Worker } = await import("bullmq");
  const { default: IORedis } = await import("ioredis");
  const connection = new IORedis(redisUrl, { maxRetriesPerRequest: null });

  const worker = new Worker(
    "purchase-jobs",
    async (job) => {
      console.log(`[worker] ${job.name}`, job.data);
      switch (job.name) {
        case "po-notify":
          // Integrate Twilio WhatsApp / email here
          break;
        case "claim-document":
          // Generate claim PDF and set documentUrl
          break;
        case "pricelist-expiry-scan": {
          const tenantId = (job.data as { tenantId: string }).tenantId;
          const n = await flagExpiringPriceLists(tenantId, 7);
          console.log(`[worker] flagged ${n} expiring price lists`);
          break;
        }
      }
    },
    { connection }
  );

  worker.on("failed", (job, err) => {
    console.error(`[worker] failed ${job?.name}`, err);
  });

  console.log("[worker] listening on purchase-jobs");
}

main().catch(console.error);
