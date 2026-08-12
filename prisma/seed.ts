import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import "dotenv/config";

// 1. إنشاء الـ Connection Pool باستخدام مكتبة pg
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

// 2. ربط الـ Pool بالـ PrismaPg Adapter
const adapter = new PrismaPg(pool);

// 3. تمرير الـ Adapter لـ PrismaClient
const prisma = new PrismaClient({ adapter }) as any;
async function main() {
  console.log('🌱 Starting database seed...');

  // 1. Clean old data
  await prisma.order.deleteMany();
  await prisma.product.deleteMany();

  // 2. Create sample products
  console.log('📦 Creating products...');
  const productsData = [
    { name: 'MacBook Pro 16', category: 'Electronics', price: 2499.99 },
    { name: 'Logitech MX Master 3S', category: 'Accessories', price: 99.99 },
    { name: 'Dell UltraSharp 27', category: 'Electronics', price: 499.99 },
    { name: 'Keychron K2 Keyboard', category: 'Accessories', price: 89.99 },
    { name: 'Sony WH-1000XM5', category: 'Audio', price: 399.99 },
  ];

  await prisma.product.createMany({ data: productsData });
  const products = await prisma.product.findMany();

  // 3. Generate 10,000 orders
  console.log('🛒 Generating 10,000 orders...');
  const statuses = [
    'COMPLETED',
    'COMPLETED',
    'COMPLETED',
    'PENDING',
    'CANCELLED',
  ] as const;

  const ordersData = [];
  const TOTAL_ORDERS = 10000;
  const now = new Date();

  for (let i = 0; i < TOTAL_ORDERS; i++) {
    const randomProduct = products[Math.floor(Math.random() * products.length)];
    const randomQuantity = Math.floor(Math.random() * 3) + 1;
    const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];

    const randomDaysAgo = Math.floor(Math.random() * 365);
    const createdAt = new Date(now.getTime() - randomDaysAgo * 24 * 60 * 60 * 1000);

    ordersData.push({
      productId: randomProduct.id,
      quantity: randomQuantity,
      totalAmount: randomProduct.price * randomQuantity,
      status: randomStatus,
      createdAt,
    });
  }

  // 4. Bulk insert
  await prisma.order.createMany({
    data: ordersData,
  });

  console.log(`✅ Successfully seeded ${TOTAL_ORDERS} orders!`);
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end(); // قفل الـ Pool بعد الانتهاء
  });