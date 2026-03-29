import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { CreatePdfJobDto } from './dto/create-pdf-job.dto';
import { JobsService } from './jobs.service';

@Controller('pdf-jobs')
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  async createJob(@Body() dto: CreatePdfJobDto) {
    return this.jobsService.createJob(dto.text);
  }

  @Get()
  async getAllJobs() {
    return this.jobsService.getAllJobs();
  }

  @Get(':id')
  async getJobStatus(@Param('id') id: string) {
    return this.jobsService.getJobStatus(id);
  }
}
