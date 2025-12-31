import { Queue, Worker } from 'bullmq';
import { ValuationSnapshot } from '../models/ValuationSnapshot';
import Redis from 'ioredis';

// Parse Redis URL to extract connection details
const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
const redisPassword = process.env.REDIS_PASSWORD;

// Parse Redis URL to extract host, port, and password if present
const parseRedisUrl = (url: string) => {
  try {
    const parsed = new URL(url);
    return {
      host: parsed.hostname,
      port: parseInt(parsed.port) || 6379,
      password: parsed.password || redisPassword || undefined,
      db: parsed.pathname ? parseInt(parsed.pathname.slice(1)) : 0,
    };
  } catch {
    // Fallback for simple format
    return {
      host: 'localhost',
      port: 6379,
      password: redisPassword || undefined,
      db: 0,
    };
  }
};

const redisConfig = parseRedisUrl(redisUrl);

// Create Redis connection with proper error handling
let redisConnection: Redis | null = null;
let valuationQueue: Queue | null = null;
let valuationWorker: Worker | null = null;

try {
  redisConnection = new Redis({
    host: redisConfig.host,
    port: redisConfig.port,
    password: redisConfig.password,
    db: redisConfig.db,
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    retryStrategy: (times) => {
      if (times > 3) {
        console.warn('Redis connection failed after 3 retries. Queue functionality disabled.');
        return null; // Stop retrying
      }
      return Math.min(times * 200, 2000);
    },
    lazyConnect: true, // Don't connect immediately
  });

  redisConnection.on('error', (err) => {
    console.error('Redis connection error:', err.message);
    // Don't crash the app if Redis fails
  });

  redisConnection.on('connect', () => {
    console.log('Redis connected successfully');
  });

  // Attempt to connect
  redisConnection.connect().catch((err) => {
    console.warn('Redis connection failed. Queue functionality will be disabled:', err.message);
    redisConnection = null;
  });

  // Create queue and worker only if connection is available
  if (redisConnection) {
    valuationQueue = new Queue('valuation', {
      connection: redisConnection,
    });

    valuationWorker = new Worker(
      'valuation',
      async (job) => {
        const { propertyId, orgId } = job.data;

        // Simulate valuation calculation (in production, this would call an external API)
        const mockValuation = Math.floor(Math.random() * 1000000) + 500000; // $500k - $1.5M

        const snapshot = new ValuationSnapshot({
          propertyId,
          orgId,
          valuation: mockValuation,
          currency: 'USD',
          snapshotDate: new Date(),
          metadata: {
            jobId: job.id,
            processedAt: new Date().toISOString(),
          },
        });

        await snapshot.save();

        return { snapshotId: snapshot._id, valuation: mockValuation };
      },
      {
        connection: redisConnection!,
      }
    );

    valuationWorker.on('completed', (job) => {
      console.log(`Valuation snapshot job ${job.id} completed`);
    });

    valuationWorker.on('failed', (job, err) => {
      console.error(`Valuation snapshot job ${job?.id} failed:`, err);
    });
  }
} catch (error) {
  console.warn('Failed to initialize Redis. Queue functionality disabled:', (error as Error).message);
}

// Export with null checks
export { valuationQueue };
export { valuationWorker };
