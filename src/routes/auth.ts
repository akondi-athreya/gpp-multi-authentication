import { Router } from "express";
import passport from "passport";
import bcrypt from "bcryptjs";
import { prisma } from "../config/database";
import {
	checkAuthRateLimit,
	clearAuthFailures,
	recordAuthFailure,
} from "../middleware/authRateLimit";
import {
	createAccessToken,
	createRefreshToken,
	verifyRefreshToken,
} from "../utils/tokens";

const router = Router();

const getDisplayName = (user: {
	email: string;
	talentProfile?: { fullName: string } | null;
	companyProfile?: { name: string } | null;
	investorProfile?: { fullName: string } | null;
}): string => {
	return (
		user.talentProfile?.fullName ||
		user.companyProfile?.name ||
		user.investorProfile?.fullName ||
		user.email.split("@")[0]
	);
};

const toRoleResponse = (role: string): string => {
	return role === "ADMIN" ? "admin" : "user";
};

router.post("/register", async (req, res, next) => {
	try {
		if (!(await checkAuthRateLimit(req, res))) {
			return;
		}

		const { name, email, password } = req.body as {
			name?: string;
			email?: string;
			password?: string;
		};

		if (!name || !email || !password || password.length < 8) {
			await recordAuthFailure(req, res);
			return res.status(400).json({
				success: false,
				message: "Invalid request body",
			});
		}

		const normalizedEmail = email.toLowerCase();
		const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
		if (!emailRegex.test(normalizedEmail)) {
			await recordAuthFailure(req, res);
			return res.status(400).json({
				success: false,
				message: "Invalid email",
			});
		}

		const existingUser = await prisma.user.findUnique({
			where: { email: normalizedEmail },
		});

		if (existingUser) {
			await recordAuthFailure(req, res);
			return res.status(409).json({
				success: false,
				message: "User already exists",
			});
		}

		const passwordHash = await bcrypt.hash(password, 12);
		const user = await prisma.user.create({
			data: {
				email: normalizedEmail,
				passwordHash,
				role: "TALENT",
				talentProfile: {
					create: {
						fullName: name,
						skills: [],
					},
				},
			},
			include: {
				talentProfile: true,
				companyProfile: true,
				investorProfile: true,
			},
		});

		await clearAuthFailures(req);
		return res.status(201).json({
			id: user.id,
			name: getDisplayName(user),
			email: user.email,
			role: toRoleResponse(user.role),
		});
	} catch (error) {
		return next(error);
	}
});

router.post("/login", async (req, res, next) => {
	try {
		if (!(await checkAuthRateLimit(req, res))) {
			return;
		}

		const { email, password } = req.body as {
			email?: string;
			password?: string;
		};

		if (!email || !password) {
			await recordAuthFailure(req, res);
			return res.status(400).json({
				success: false,
				message: "Invalid request body",
			});
		}

		const normalizedEmail = email.toLowerCase();
		const user = await prisma.user.findUnique({
			where: { email: normalizedEmail },
			include: {
				talentProfile: true,
				companyProfile: true,
				investorProfile: true,
			},
		});

		if (!user || !user.passwordHash) {
			await recordAuthFailure(req, res);
			return res.status(401).json({
				success: false,
				message: "Invalid credentials",
			});
		}

		const isValidPassword = await bcrypt.compare(password, user.passwordHash);
		if (!isValidPassword) {
			await recordAuthFailure(req, res);
			return res.status(401).json({
				success: false,
				message: "Invalid credentials",
			});
		}

		const payload = {
			sub: user.id,
			email: user.email,
			role: user.role,
		};

		await clearAuthFailures(req);
		return res.status(200).json({
			accessToken: createAccessToken(payload),
			refreshToken: createRefreshToken(payload),
		});
	} catch (error) {
		return next(error);
	}
});

router.get(
	"/google",
	passport.authenticate("google", {
		scope: ["profile", "email"],
		session: false,
	})
);

router.get(
	"/github",
	passport.authenticate("github", {
		scope: ["user:email"],
		session: false,
	})
);

router.get(
	"/google/callback",
	(req, res, next) => {
		passport.authenticate(
			"google",
			{ session: false },
			(err: Error | null, user?: { id: string; email: string; role: string }) => {
				if (err || !user) {
					if (err) {
						console.error("Google OAuth callback failed:", err.message);
					}
					return res.status(401).json({
						success: false,
						message:
							process.env.NODE_ENV === "production"
								? "Authentication failed"
								: err?.message || "Authentication failed",
					});
				}

				const payload = {
					sub: user.id,
					email: user.email,
					role: user.role,
				};

				return res.status(200).json({
					accessToken: createAccessToken(payload),
					refreshToken: createRefreshToken(payload),
				});
			}
		)(req, res, next);
	}
);

router.get(
	"/github/callback",
	(req, res, next) => {
		passport.authenticate(
			"github",
			{ session: false },
			(err: Error | null, user?: { id: string; email: string; role: string }) => {
				if (err || !user) {
					if (err) {
						console.error("GitHub OAuth callback failed:", err.message);
					}
					return res.status(401).json({
						success: false,
						message:
							process.env.NODE_ENV === "production"
								? "Authentication failed"
								: err?.message || "Authentication failed",
					});
				}

				const payload = {
					sub: user.id,
					email: user.email,
					role: user.role,
				};

				return res.status(200).json({
					accessToken: createAccessToken(payload),
					refreshToken: createRefreshToken(payload),
				});
			}
		)(req, res, next);
	}
);

router.post("/refresh", async (req, res, next) => {
	try {
		const { refreshToken } = req.body as { refreshToken?: string };

		if (!refreshToken) {
			return res.status(401).json({
				success: false,
				message: "Refresh token is required",
			});
		}

		const payload = verifyRefreshToken(refreshToken);
		return res.status(200).json({
			accessToken: createAccessToken({
				sub: payload.sub,
				email: payload.email,
				role: payload.role,
			}),
		});
	} catch (error) {
		return res.status(401).json({
			success: false,
			message: "Invalid or expired refresh token",
		});
	}
});

router.post("/logout", (_req, res) => {
	return res.status(200).json({ success: true, message: "Logged out" });
});

router.get("/failure", (_req, res) => {
	res.status(401).json({ success: false, message: "Authentication failed" });
});

export default router;
