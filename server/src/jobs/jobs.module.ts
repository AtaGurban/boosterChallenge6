import { Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue, QueueEvents, Worker } from 'bullmq';
import IORedis from 'ioredis';
import { PrismaService } from '../prisma/prisma.service';
import { PdfGeneratorService } from '../services/pdf-generator.service';
import {
  PDF_QUEUE,
  PDF_QUEUE_EVENTS,
  PDF_QUEUE_NAME,
  PDF_WORKER,
  REDIS_CONNECTION,
} from './jobs.constants';
import { JobsController } from './jobs.controller';
import { JobsService } from './jobs.service';

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

@Module({
  controllers: [JobsController],
  providers: [
    PdfGeneratorService,
    {
      provide: REDIS_CONNECTION,
      inject: [ConfigService],
      useFactory: (configService: ConfigService): IORedis => {
        const host = configService.get<string>('REDIS_HOST') ?? '127.0.0.1';
        const port = Number(configService.get<string>('REDIS_PORT') ?? 6379);

        const redis = new IORedis({
          host,
          port,
          maxRetriesPerRequest: null,
        });

        const logger = new Logger('RedisConnection');
        redis.on('error', (err) => logger.error(`Redis Error: ${err.message}`, err.stack));

        return redis;
      },
    },
    {
      provide: PDF_QUEUE,
      inject: [REDIS_CONNECTION],
      useFactory: (connection: IORedis): Queue =>
        new Queue(PDF_QUEUE_NAME, {
          connection,
          defaultJobOptions: {
            attempts: 3,
            backoff: {
              type: 'exponential',
              delay: 2000,
            },
            removeOnComplete: false,
            removeOnFail: false,
          },
        }),
    },
    {
      provide: PDF_QUEUE_EVENTS,
      inject: [REDIS_CONNECTION],
      useFactory: (connection: IORedis): QueueEvents =>
        new QueueEvents(PDF_QUEUE_NAME, {
          connection: connection.duplicate(),
        }),
    },
    {
      provide: PDF_WORKER,
      inject: [ConfigService, REDIS_CONNECTION, PdfGeneratorService, PrismaService],
      useFactory: (
        configService: ConfigService,
        connection: IORedis,
        pdfGeneratorService: PdfGeneratorService,
        prisma: PrismaService,
      ): Worker => {
        const concurrency = Number(
          configService.get<string>('QUEUE_CONCURRENCY') ?? 2,
        );
        const limiterMax = Number(
          configService.get<string>('QUEUE_RATE_MAX') ?? 5,
        );
        const limiterDuration = Number(
          configService.get<string>('QUEUE_RATE_DURATION_MS') ?? 10000,
        );
        const artificialDelayMs = Number(
          configService.get<string>('JOB_DELAY_MS') ?? 12000,
        );

        const logger = new Logger('PdfWorker');

        const worker = new Worker(
          PDF_QUEUE_NAME,
          async (job) => {
            await sleep(artificialDelayMs);
            return pdfGeneratorService.generatePdf(String(job.data.text ?? ''), job.id!);
          },
          {
            connection: connection.duplicate(),
            concurrency,
            limiter: {
              max: limiterMax,
              duration: limiterDuration,
            },
          },
        );

        worker.on('completed', async (job) => {
          logger.log(`Job ${job.id} has completed successfully!`);
          if (job?.id) {
            await prisma.jobRecord.update({
              where: { jobId: String(job.id) },
              data: {
                status: 'completed',
                finishedAt: new Date(),
                fileName: job.returnvalue?.fileName,
                publicUrl: job.returnvalue?.publicUrl,
                sizeBytes: job.returnvalue?.sizeBytes,
              },
            });
          }
        });

        worker.on('failed', async (job, err) => {
          logger.error(`Job ${job?.id} has failed with error: ${err.message}`, err.stack);
          if (job?.id) {
            await prisma.jobRecord.update({
              where: { jobId: String(job.id) },
              data: {
                status: 'failed',
                finishedAt: new Date(),
                error: err.message,
              },
            });
          }
        });

        return worker;
      },
    },
    JobsService,
  ],
  exports: [JobsService],
})
export class JobsModule {}
