import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import { createWriteStream, promises as fs } from 'fs';
import { join } from 'path';

export interface GeneratedPdfInfo {
  fileName: string;
  filePath: string;
  publicUrl: string;
  sizeBytes: number;
}

@Injectable()
export class PdfGeneratorService {
  async generatePdf(text: string, jobId: string): Promise<GeneratedPdfInfo> {
    const outputDir = join(process.cwd(), 'files', 'generated-files');
    await fs.mkdir(outputDir, { recursive: true });

    const fileName = `document-${jobId}.pdf`;
    const filePath = join(outputDir, fileName);

    await new Promise<void>((resolve, reject) => {
      const doc = new PDFDocument({
        margin: 40,
      });

      const fontPath = join(process.cwd(), 'assets', 'fonts', 'arial.ttf');
      doc.font(fontPath);

      const stream = createWriteStream(filePath);

      stream.on('finish', () => resolve());
      stream.on('error', (error) => reject(error));
      doc.on('error', (error) => reject(error));

      doc.pipe(stream);
      doc.fontSize(20).text('Generated in background queue', { underline: true });
      doc.moveDown();
      doc.fontSize(12).text(`Job ID: ${jobId}`);
      doc.moveDown();
      doc.text('User text:');
      doc.moveDown(0.5);
      doc.text(text, {
        align: 'left',
      });
      doc.end();
    });

    const stat = await fs.stat(filePath);

    return {
      fileName,
      filePath,
      publicUrl: `/static/generated-files/${fileName}`,
      sizeBytes: stat.size,
    };
  }
}
