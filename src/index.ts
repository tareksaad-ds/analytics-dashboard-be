import express from 'express';
import { AnalyticsService } from './services/analyics.service.js';
import { redisClient } from './config/redis.js';
import { cacheMiddleware } from './middleware/redis-middleware.js';

const app = express();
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