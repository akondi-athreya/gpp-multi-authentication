import "express-session";
import { User as PrismaUser } from "../generated/prisma/client";

type AuthUser = {
    id: string;
    email: string;
    role: string;
};

declare global {
    namespace Express {
        interface Session {
            userId?: string;
        }
        interface User extends PrismaUser {}
        interface Request {
            authUser?: AuthUser;
        }
    }
}

declare module "express" {
    interface Request {
        user?: any;
    }
}