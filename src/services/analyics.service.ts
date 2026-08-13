import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import "dotenv/config";
import { redisClient } from '../config/redis.js';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter }) as any;

export class AnalyticsService {
    static async getOverview() {
    const cacheKey = 'analytics:overview';
    const cachedData = await redisClient.get(cacheKey);
    if (cachedData) {
      console.log('⚡ Cache Hit! Serving from Redis (Overview)');
      return JSON.parse(cachedData);
    }
    console.log('🐢 Cache Miss! Fetching Overview from PostgreSQL');

    const aggregateResult = await prisma.order.aggregate({
      _sum: { totalAmount: true },
      _avg: { totalAmount: true },
      _count: { id: true },
      where: { status: 'COMPLETED' },
    });

    const totalOrdersCount = await prisma.order.count();

    const result = {
      totalRevenue: aggregateResult._sum.totalAmount || 0,
      averageOrderValue: Math.round((aggregateResult._avg.totalAmount || 0) * 100) / 100,
      completedOrdersCount: aggregateResult._count.id || 0,
      totalOrdersCount,
    };

    await redisClient.setEx(cacheKey, 60, JSON.stringify(result));

    return result;
  }

  static async getSalesByProduct() {
    const cacheKey = 'analytics:sales-by-product';
    const cachedData = await redisClient.get(cacheKey);
    if (cachedData) {
      console.log('⚡ Cache Hit! Serving from Redis (Sales By Product)');
      return JSON.parse(cachedData);
    }
    console.log('🐢 Cache Miss! Fetching Sales By Product from PostgreSQL');

    const result = await prisma.order.groupBy({
      by: ['productId'],
      _sum: {
        quantity: true,
        totalAmount: true,
      },
      where: {
        status: 'COMPLETED',
      },
      orderBy: {
        _sum: {
          totalAmount: 'desc',
        },
      },
    });
    await redisClient.setEx(cacheKey, 60, JSON.stringify(result));

    return result;
  }
}