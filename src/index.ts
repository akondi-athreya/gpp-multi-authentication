import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import session from "express-session";
import passport from "passport";

import { prisma } from "./config/database";
import "./strategies/google";
import "./strategies/github";
import authRoutes from "./routes/auth";
import userRoutes from "./routes/user";
import { errorHandler } from "./middleware/errorHandler";

const app = express();

app.use(helmet());
app.use(cors({ origin: "http://localhost:3000", credentials: true }));
app.use(morgan("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
    session({
        secret: process.env.SESSION_SECRET || "secret",
        resave: false,
        saveUninitialized: false,
        cookie: { secure: false, httpOnly: true, maxAge: 24 * 60 * 60 * 1000 },
    })
);

app.use(passport.initialize());
app.use(passport.session());

app.get("/health", (_req, res) => {
    res.status(200).json({ success: true });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/auth", authRoutes);
app.use("/users", userRoutes);

app.use(errorHandler);

const PORT = process.env.PORT || 8080;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});