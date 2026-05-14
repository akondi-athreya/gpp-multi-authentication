import { PrismaClient } from "../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL || "",
});

export const prisma = new PrismaClient({ adapter });

prisma.$connect()
    .then(() => {
        console.log("Connected to the database");
    })
    .catch((err: unknown) => {
        console.error("Error connecting to the database:", err);
    });