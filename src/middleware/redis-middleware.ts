import type { Request, Response, NextFunction } from "express";
import { redisClient } from "../config/redis.js";

/**
 * Generic Redis Caching Middleware
 * @param duration Duration in seconds to store in cache (default: 60 seconds)
 */
export function cacheMiddleware(duration: number = 60) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const cacheKey = `cache:${req.originalUrl || req.url}`;

    try {
      const cachedData = await redisClient.get(cacheKey);

      if (cachedData) {
        console.log(`⚡ Cache Hit! [${cacheKey}]`);
        return res.json(JSON.parse(cachedData));
      }
      console.log(`🐢 Cache Miss! [${cacheKey}]`);
      const originalJson = res.json.bind(res);

      res.json = (body: any) => {
        redisClient.setEx(cacheKey, duration, JSON.stringify(body)).catch((err) => {
          console.error("Failed to save to Redis:", err);
        });
        return originalJson(body);
      };

      next();
    } catch (error) {
      console.error("Cache middleware error:", error);
      next()    
    }
  };
}