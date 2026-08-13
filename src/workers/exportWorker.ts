// src/workers/pdfExportWorker.ts
import { Worker } from 'bullmq';
import puppeteer from 'puppeteer';
import fs from 'fs/promises';
import path from 'path';
import { AnalyticsService } from '../services/analyics.service.js';

export const EXPORTS_DIR = path.resolve('exports');

const worker = new Worker(
  'pdf-export',
  async job => {
    console.log(`📄 Generating PDF for job ${job.id}`);

    try {
      await job.updateProgress(10);

      // 1. Fetch real analytics data
      const [overview, salesByProduct] = await Promise.all([
        AnalyticsService.getOverview(),
        AnalyticsService.getSalesByProduct(),
      ]);

      await job.updateProgress(50);

      // 2. Generate HTML content
      const rows = salesByProduct
        .map(
          (item: any) => `
            <tr>
              <td>${item.productId}</td>
              <td>${item._sum.quantity ?? 0}</td>
              <td>$${Number(item._sum.totalAmount ?? 0).toFixed(2)}</td>
            </tr>`
        )
        .join('');

      const htmlContent = `
        <!DOCTYPE html>
        <html>
          <head>
            <title>Analytics Report</title>
            <style>
              body { font-family: Arial; margin: 20px; }
              h1 { color: #333; }
              .metric { margin: 10px 0; padding: 10px; background: #f5f5f5; }
              table { width: 100%; border-collapse: collapse; margin-top: 20px; }
              th, td { text-align: left; padding: 8px; border-bottom: 1px solid #ddd; }
              th { background: #f0f0f0; }
            </style>
          </head>
          <body>
            <h1>📊 Analytics Report</h1>
            <div class="metric">
              <strong>Total Revenue:</strong> $${Number(overview.totalRevenue).toFixed(2)}
            </div>
            <div class="metric">
              <strong>Average Order Value:</strong> $${Number(overview.averageOrderValue).toFixed(2)}
            </div>
            <div class="metric">
              <strong>Completed Orders:</strong> ${overview.completedOrdersCount}
            </div>
            <div class="metric">
              <strong>Total Orders:</strong> ${overview.totalOrdersCount}
            </div>
            <h2>Sales by Product</h2>
            <table>
              <thead>
                <tr><th>Product ID</th><th>Quantity Sold</th><th>Revenue</th></tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>
            <p>Generated on ${new Date().toLocaleString()}</p>
          </body>
        </html>
      `;

      await job.updateProgress(70);

      // 3. Convert HTML to PDF
      const browser = await puppeteer.launch();
      const page = await browser.newPage();
      await page.setContent(htmlContent, { waitUntil: 'load' });
      const pdfBuffer = await page.pdf({ format: 'A4' });
      await browser.close();

      await job.updateProgress(90);

      // 4. Save PDF to disk
      await fs.mkdir(EXPORTS_DIR, { recursive: true });
      const fileName = `analytics_${job.id}_${Date.now()}.pdf`;
      await fs.writeFile(path.join(EXPORTS_DIR, fileName), pdfBuffer);

      await job.updateProgress(100);
      console.log(`✅ PDF generated: ${fileName}`);
      return { fileName, success: true };
    } catch (error) {
      console.error(`❌ PDF generation failed:`, error);
      throw error; // BullMQ will retry
    }
  },
  { connection: { host: 'localhost', port: 6379 } }
);

worker.on('completed', job => {
  console.log(`✅ Job ${job.id} completed`);
});

worker.on('failed', (job, err) => {
  console.log(`❌ Job ${job?.id} failed: ${err.message}`);
});