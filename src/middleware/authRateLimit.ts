import { Request, Response } from "express";

type RateLimitEntry = {
    count: number;
    resetAt: number;
    blockedUntil: number;
};

const MAX_FAILED_REQUESTS = 10;
const WINDOW_MS = 60 * 1000;
const storage = new Map<string, RateLimitEntry>();

const getKey = (req: Request): string => {
    const ip = req.ip || req.socket.remoteAddress || "unknown";
    return `${ip}:${req.path}`;
};

const setHeaders = (res: Response, remaining: number, resetAt: number): void => {
    res.setHeader("X-RateLimit-Limit", String(MAX_FAILED_REQUESTS));
    res.setHeader("X-RateLimit-Remaining", String(Math.max(0, remaining)));
    res.setHeader("X-RateLimit-Reset", String(Math.ceil(resetAt / 1000)));
};

export const checkAuthRateLimit = (req: Request, res: Response): boolean => {
    const now = Date.now();
    const key = getKey(req);
    const entry = storage.get(key);

    if (!entry) {
        const resetAt = now + WINDOW_MS;
        setHeaders(res, MAX_FAILED_REQUESTS, resetAt);
        return true;
    }

    if (entry.resetAt <= now) {
        const resetAt = now + WINDOW_MS;
        storage.set(key, { count: 0, resetAt, blockedUntil: 0 });
        setHeaders(res, MAX_FAILED_REQUESTS, resetAt);
        return true;
    }

    if (entry.blockedUntil > now) {
        setHeaders(res, 0, entry.resetAt);
        res.status(429).json({
            success: false,
            message: "Too many failed requests. Please try again later.",
        });
        return false;
    }

    setHeaders(res, MAX_FAILED_REQUESTS - entry.count, entry.resetAt);
    return true;
};

export const recordAuthFailure = (req: Request, res: Response): void => {
    const now = Date.now();
    const key = getKey(req);
    const existing = storage.get(key);

    if (!existing || existing.resetAt <= now) {
        const resetAt = now + WINDOW_MS;
        const count = 1;
        storage.set(key, {
            count,
            resetAt,
            blockedUntil: count >= MAX_FAILED_REQUESTS ? resetAt : 0,
        });
        setHeaders(res, MAX_FAILED_REQUESTS - count, resetAt);
        return;
    }

    existing.count += 1;
    if (existing.count >= MAX_FAILED_REQUESTS) {
        existing.blockedUntil = existing.resetAt;
    }
    storage.set(key, existing);
    setHeaders(res, MAX_FAILED_REQUESTS - existing.count, existing.resetAt);
};

export const clearAuthFailures = (req: Request): void => {
    const key = getKey(req);
    storage.delete(key);
};
