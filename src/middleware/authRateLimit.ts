import { Request, Response } from "express";
import { client } from "../config/redis";

const MAX_FAILED_REQUESTS = 10;
const WINDOW_SEC = 60; // 60 seconds

const getKey = (req: Request): string => {
    const ip = req.ip || req.socket.remoteAddress || "unknown";
    return `rl:${ip}:${req.path}`;
};

const setHeaders = (res: Response, remaining: number, resetAt: number): void => {
    res.setHeader("X-RateLimit-Limit", String(MAX_FAILED_REQUESTS));
    res.setHeader("X-RateLimit-Remaining", String(Math.max(0, remaining)));
    res.setHeader("X-RateLimit-Reset", String(Math.ceil(resetAt / 1000)));
};

export const checkAuthRateLimit = async (
    req: Request,
    res: Response
): Promise<boolean> => {
    try {
        const key = getKey(req);
        const countStr = await client.get(key);
        const count = parseInt(countStr || "0", 10) || 0;
        const ttl = await client.ttl(key);
        const resetAtMs = Date.now() + ((ttl > 0 ? ttl : WINDOW_SEC) * 1000);
        setHeaders(res, MAX_FAILED_REQUESTS - count, resetAtMs);

        if (count >= MAX_FAILED_REQUESTS) {
            res.status(429).json({
                success: false,
                message: "Too many failed requests. Please try again later.",
            });
            return false;
        }

        return true;
    } catch (err) {
        console.error("Rate limit Redis error:", err);
        // Fail open on Redis errors to avoid blocking legitimate users
        return true;
    }
};

export const recordAuthFailure = async (
    req: Request,
    res: Response
): Promise<void> => {
    try {
        const key = getKey(req);
        const count = await client.incr(key);
        if (count === 1) {
            await client.expire(key, WINDOW_SEC);
        }
        const ttl = await client.ttl(key);
        const resetAtMs = Date.now() + ((ttl > 0 ? ttl : WINDOW_SEC) * 1000);
        const remaining = Math.max(0, MAX_FAILED_REQUESTS - count);
        setHeaders(res, remaining, resetAtMs);
    } catch (err) {
        console.error("Rate limit Redis error:", err);
    }
};

export const clearAuthFailures = async (req: Request): Promise<void> => {
    try {
        const key = getKey(req);
        await client.del(key);
    } catch (err) {
        console.error("Rate limit Redis error:", err);
    }
};
