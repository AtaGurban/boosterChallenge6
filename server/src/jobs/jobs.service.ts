import {
  Inject,
  Injectable,
  NotFoundException,
  OnModuleDestroy,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Job, Queue, QueueEvents, Worker } from 'bullmq';
import {
  PDF_QUEUE,
  PDF_QUEUE_EVENTS,
  PDF_WORKER,
  REDIS_CONNECTION,
} from './jobs.constants';
import IORedis from 'ioredis';

export interface JobApiResponse {
  jobId: string;
  status: string;
  createdAt: string;
  finishedAt: string | null;
  file: {
    fileName: string;
    publicUrl: string | null;
    sizeBytes: number | null;
  };
  error: string | null;
}

@Injectable()
export class JobsService implements OnModuleDestroy {
  constructor(
    @Inject(PDF_QUEUE) private readonly queue: Queue,
    @Inject(PDF_QUEUE_EVENTS) private readonly queueEvents: QueueEvents,
    @Inject(PDF_WORKER) private readonly worker: Worker,
    @Inject(REDIS_CONNECTION) private readonly redis: IORedis,
    private readonly prisma: PrismaService,
  ) {}

  async createJob(text: string): Promise<JobApiResponse> {
    const job = await this.queue.add('generate-pdf', {
      text,
    });

    const jobRecord = await this.prisma.jobRecord.create({
      data: {
        jobId: String(job.id),
        status: 'pending',
        text,
      },
    });

    return {
      jobId: jobRecord.jobId,
      status: jobRecord.status,
      createdAt: jobRecord.createdAt.toISOString(),
      finishedAt: null,
      file: {
        fileName: `document-${jobRecord.jobId}.pdf`,
        publicUrl: null,
        sizeBytes: null,
      },
      error: null,
    };
  }

  async getAllJobs(): Promise<JobApiResponse[]> {
    const jobs = await this.prisma.jobRecord.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    
    return jobs.map(jobRecord => ({
      jobId: jobRecord.jobId,
      status: jobRecord.status,
      createdAt: jobRecord.createdAt.toISOString(),
      finishedAt: jobRecord.finishedAt ? jobRecord.finishedAt.toISOString() : null,
      file: {
        fileName: jobRecord.fileName ?? `document-${jobRecord.jobId}.pdf`,
        publicUrl: jobRecord.publicUrl ?? null,
        sizeBytes: jobRecord.sizeBytes ?? null,
      },
      error: jobRecord.error ?? null,
    }));
  }

  async getJobStatus(jobId: string): Promise<JobApiResponse> {
    const jobRecord = await this.prisma.jobRecord.findUnique({
      where: { jobId },
    });

    if (!jobRecord) {
      throw new NotFoundException(`Job ${jobId} not found`);
    }

    return {
      jobId: jobRecord.jobId,
      status: jobRecord.status,
      createdAt: jobRecord.createdAt.toISOString(),
      finishedAt: jobRecord.finishedAt ? jobRecord.finishedAt.toISOString() : null,
      file: {
        fileName: jobRecord.fileName ?? `document-${jobRecord.jobId}.pdf`,
        publicUrl: jobRecord.publicUrl ?? null,
        sizeBytes: jobRecord.sizeBytes ?? null,
      },
      error: jobRecord.error ?? null,
    };
  }

  async onModuleDestroy(): Promise<void> {
    await Promise.all([
      this.worker.close(),
      this.queueEvents.close(),
      this.queue.close(),
      this.redis.quit(),
    ]);
  }
}
