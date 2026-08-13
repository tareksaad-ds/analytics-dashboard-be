
import { createClient } from 'redis';

export const redisClient = createClient({
    url: 'redis://localhost:6379' // Default local port
});

redisClient.on('error', (err: Error) => console.error('Redis Client Error', err));
redisClient.on('connect', () => console.log('Connected to Redis successfully!'))