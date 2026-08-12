// If TypeScript cannot find the 'redis' types in this environment, use require and
// ignore the missing-module TS error to allow compilation/runtime to proceed.
// @ts-ignore
import { createClient } from 'redis';

export const redisClient = createClient({
    url: 'redis://localhost:6379' // Default local port
});

redisClient.on('error', (err: Error) => console.error('Redis Client Error', err));
redisClient.on('connect', () => console.log('Connected to Redis successfully!'));