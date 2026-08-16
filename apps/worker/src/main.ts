import { Worker, type Job } from 'bullmq';
import { Redis } from 'ioredis';
import { prisma } from '@northstar/database';
import { crawlSite } from './crawl-site.js';

const connection = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
});
const queueName = process.env.CRAWLER_QUEUE_NAME ?? 'seo-crawls';

const worker = new Worker(
  queueName,
  async (job: Job<{ crawlId: string }>) => crawlSite(job.data.crawlId),
  { connection, concurrency: 2 },
);

worker.on('completed', (job) => console.info(JSON.stringify({ event: 'crawl_job_completed', crawlId: job.data.crawlId })));
worker.on('failed', (job, error) => console.error(JSON.stringify({ event: 'crawl_job_failed', crawlId: job?.data.crawlId, message: error.message })));

async function shutdown(signal: string) {
  console.info(JSON.stringify({ event: 'worker_shutdown', signal }));
  await worker.close();
  await connection.quit();
  await prisma.$disconnect();
  process.exit(0);
}

process.once('SIGINT', () => void shutdown('SIGINT'));
process.once('SIGTERM', () => void shutdown('SIGTERM'));
console.info(JSON.stringify({ event: 'worker_started', queueName }));
