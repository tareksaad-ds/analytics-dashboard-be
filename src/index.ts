import express from 'express';
import cors from 'cors';
import { AnalyticsService } from './services/analyics.service.js';
import { redisClient } from './config/redis.js';
import { cacheMiddleware } from './middleware/redis-middleware.js';
import { pdfExportQueue } from './queues/exportQueue.js';
import { EXPORTS_DIR } from './workers/exportWorker.js';
import path from 'path';

const app = express();
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3001' }));
app.use(express.json());

app.get('/api/analytics/overview', cacheMiddleware(60), async (req, res) => {
  try {
    console.time('Fetch Time'); // 👈 ابدأ حساب الوقت
    const data = await AnalyticsService.getOverview();
    console.timeEnd('Fetch Time'); // 👈 اطبع الوقت المستغرق
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

app.get('/api/analytics/sales-by-product', cacheMiddleware(60), async (req, res) => {
  try {
    const data = await AnalyticsService.getSalesByProduct();
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

app.post('/api/export-pdf', async (req, res) => {
  try {
    const job = await pdfExportQueue.add('export', {
      userId: req.body?.userId,
      dateRange: req.body?.dateRange,
    });

    res.json({
      success: true,
      message: 'PDF export started',
      jobId: job.id,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

app.get('/api/export-status/:jobId', async (req, res) => {
  const job = await pdfExportQueue.getJob(req.params.jobId);
  if (!job) {
    return res.status(404).json({ error: 'Job not found' });
  }
  res.json({
    status: await job.getState(),
    progress: job.progress,
  });
});

app.get('/api/export-download/:jobId', async (req, res) => {
  const job = await pdfExportQueue.getJob(req.params.jobId);
  if (!job) {
    return res.status(404).json({ error: 'Job not found' });
  }

  const state = await job.getState();
  if (state !== 'completed') {
    return res.status(409).json({ error: 'Export is not ready yet', status: state });
  }

  const fileName = (job.returnvalue as { fileName?: string } | undefined)?.fileName;
  if (!fileName) {
    return res.status(500).json({ error: 'Export completed without a file' });
  }

  res.download(path.join(EXPORTS_DIR, fileName), 'analytics-report.pdf');
});

const PORT = process.env.PORT || 3000;
async function startServer() {
  await redisClient.connect();
  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
  });
}
startServer().catch((error) => {
  console.error('❌ Failed to start server:', error);
  process.exit(1);
});