import passport from "passport";
import { Profile, Strategy as GitHubStrategy } from "passport-github2";
import { prisma } from "../config/database";

passport.use(
	new GitHubStrategy(
		{
			clientID: process.env.GITHUB_CLIENT_ID!,
			clientSecret: process.env.GITHUB_CLIENT_SECRET!,
			callbackURL: process.env.GITHUB_CALLBACK_URL || `http://localhost:${process.env.API_PORT || 8080}/api/auth/github/callback`,
		},
		async (
			accessToken: string,
			refreshToken: string,
			profile: Profile,
			done: (error: Error | null, user?: Express.User | false) => void
		) => {
			try {
				const githubEmail = profile.emails?.[0]?.value;
				const email = githubEmail
					? githubEmail.toLowerCase()
					: `${profile.username || profile.id}@users.noreply.github.com`;

				const existingGitHubAccount = await prisma.account.findUnique({
					where: {
						provider_providerId: {
							provider: "GITHUB",
							providerId: profile.id,
						},
					},
					include: { user: true },
				});

				if (existingGitHubAccount) {
					await prisma.account.update({
						where: { id: existingGitHubAccount.id },
						data: {
							accessToken,
							refreshToken: refreshToken || null,
						},
					});

					return done(null, existingGitHubAccount.user);
				}

				let user = await prisma.user.findUnique({ where: { email } });

				if (!user) {
					user = await prisma.user.create({
						data: {
							email,
							role: "TALENT",
							talentProfile: {
								create: {
									fullName: profile.displayName || profile.username || "GitHub User",
									skills: [],
								},
							},
						},
					});
				}

				await prisma.account.create({
					data: {
						userId: user.id,
						provider: "GITHUB",
						providerId: profile.id,
						accessToken,
						refreshToken: refreshToken || null,
					},
				});

				return done(null, user);
			} catch (error) {
				console.error("GitHub strategy error:", (error as Error).message);
				return done(error as Error);
			}
		}
	)
);
