// src/queues/pdfExportQueue.ts
import { Queue } from 'bullmq';

export const pdfExportQueue = new Queue('pdf-export', {
  connection: { host: 'localhost', port: 6379 },
});