import { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "../utils/tokens";

export const isAuthenticated = (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            success: false,
            message: "Unauthorized",
        });
    }

    try {
        const token = authHeader.slice(7);
        const payload = verifyAccessToken(token);
        req.authUser = {
            id: payload.sub,
            email: payload.email,
            role: payload.role,
        };
        return next();
    } catch (_error) {
        return res.status(401).json({
            success: false,
            message: "Unauthorized",
        });
    }
};

export const requireAdmin = (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    if (!req.authUser) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    if (req.authUser.role !== "ADMIN") {
        return res.status(403).json({ success: false, message: "Forbidden" });
    }

    return next();
};