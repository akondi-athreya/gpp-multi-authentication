import jwt from "jsonwebtoken";
import { SignOptions } from "jsonwebtoken";

interface TokenPayload {
    sub: string;
    email: string;
    role: string;
}

const accessSecret = process.env.JWT_SECRET || "dev-access-secret";
const refreshSecret = process.env.JWT_REFRESH_SECRET || "dev-refresh-secret";
const accessExpiry = process.env.JWT_EXPIRATION || "15m";
const refreshExpiry = process.env.JWT_REFRESH_EXPIRATION || "7d";

export const createAccessToken = (payload: TokenPayload): string => {
    const options: SignOptions = { expiresIn: accessExpiry as SignOptions["expiresIn"] };
    return jwt.sign(payload, accessSecret, options);
};

export const createRefreshToken = (payload: TokenPayload): string => {
    const options: SignOptions = { expiresIn: refreshExpiry as SignOptions["expiresIn"] };
    return jwt.sign(payload, refreshSecret, options);
};

export const verifyAccessToken = (token: string): TokenPayload => {
    return jwt.verify(token, accessSecret) as TokenPayload;
};

export const verifyRefreshToken = (token: string): TokenPayload => {
    return jwt.verify(token, refreshSecret) as TokenPayload;
};
