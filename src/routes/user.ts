import { Router } from "express";
import { isAuthenticated, requireAdmin } from "../middleware/auth";
import { prisma } from "../config/database";

const router = Router();

const toRoleResponse = (role: string): string => {
	return role === "ADMIN" ? "admin" : "user";
};

const mapUser = (user: {
	id: string;
	email: string;
	role: string;
	talentProfile?: { fullName: string } | null;
	companyProfile?: { name: string } | null;
	investorProfile?: { fullName: string } | null;
}) => ({
	id: user.id,
	name:
		user.talentProfile?.fullName ||
		user.companyProfile?.name ||
		user.investorProfile?.fullName ||
		user.email.split("@")[0],
	email: user.email,
	role: toRoleResponse(user.role),
});

router.get("/me", isAuthenticated, async (req, res, next) => {
	try {
		const user = await prisma.user.findUnique({
			where: { id: req.authUser!.id },
			include: {
				talentProfile: true,
				companyProfile: true,
				investorProfile: true,
			},
		});

		if (!user) {
			return res.status(404).json({ success: false, message: "User not found" });
		}

		return res.status(200).json(mapUser(user));
	} catch (error) {
		return next(error);
	}
});

router.patch("/me", isAuthenticated, async (req, res, next) => {
	try {
		const { name } = req.body as { name?: string };

		if (!name || typeof name !== "string" || name.trim().length === 0) {
			return res.status(400).json({ success: false, message: "Invalid name" });
		}

		const user = await prisma.user.findUnique({ where: { id: req.authUser!.id } });
		if (!user) {
			return res.status(404).json({ success: false, message: "User not found" });
		}

		if (user.role === "TALENT") {
			const existing = await prisma.talent.findUnique({ where: { userId: user.id } });
			if (existing) {
				await prisma.talent.update({
					where: { userId: user.id },
					data: { fullName: name.trim() },
				});
			} else {
				await prisma.talent.create({
					data: { userId: user.id, fullName: name.trim(), skills: [] },
				});
			}
		} else if (user.role === "COMPANY") {
			const existing = await prisma.company.findUnique({ where: { userId: user.id } });
			if (existing) {
				await prisma.company.update({
					where: { userId: user.id },
					data: { name: name.trim() },
				});
			}
		} else {
			const existing = await prisma.investor.findUnique({ where: { userId: user.id } });
			if (existing) {
				await prisma.investor.update({
					where: { userId: user.id },
					data: { fullName: name.trim() },
				});
			}
		}

		const updated = await prisma.user.findUnique({
			where: { id: user.id },
			include: {
				talentProfile: true,
				companyProfile: true,
				investorProfile: true,
			},
		});

		return res.status(200).json(mapUser(updated!));
	} catch (error) {
		return next(error);
	}
});

router.get("/", isAuthenticated, requireAdmin, async (_req, res, next) => {
	try {
		const users = await prisma.user.findMany({
			include: {
				talentProfile: true,
				companyProfile: true,
				investorProfile: true,
			},
			orderBy: { createdAt: "asc" },
		});

		return res.status(200).json(users.map(mapUser));
	} catch (error) {
		return next(error);
	}
});

export default router;
