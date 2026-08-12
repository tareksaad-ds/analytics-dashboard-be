/// <reference types="node" />
import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "npx tsx prisma/seed.ts", // 👈 أضف السطر ده هنا
  },
  datasource: {
    url: process.env.DATABASE_URL,
  },
});