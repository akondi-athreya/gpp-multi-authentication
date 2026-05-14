import passport from "passport";
import {
    Profile,
    Strategy as GoogleStrategy,
    VerifyCallback,
} from "passport-google-oauth20";
import { prisma } from "../config/database";

passport.serializeUser((user: Express.User, done) => {
    done(null, (user as { id: string }).id);
});

passport.deserializeUser(async (id: string, done) => {
    try {
        const user = await prisma.user.findUnique({ where: { id } });
        done(null, user ?? false);
    } catch (error) {
        done(error as Error);
    }
});

passport.use(
    new GoogleStrategy(
        {
            clientID: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
            callbackURL: process.env.GOOGLE_CALLBACK_URL || `http://localhost:${process.env.API_PORT || 8080}/api/auth/google/callback`,
        },
        async (
            accessToken: string,
            refreshToken: string,
            profile: Profile,
            done: VerifyCallback
        ) => {
            try {
                const email = profile.emails?.[0]?.value?.toLowerCase();

                if (!email) {
                    return done(new Error("Google profile does not include an email"));
                }

                const existingGoogleAccount = await prisma.account.findUnique({
                    where: {
                        provider_providerId: {
                            provider: "GOOGLE",
                            providerId: profile.id,
                        },
                    },
                    include: { user: true },
                });

                if (existingGoogleAccount) {
                    await prisma.account.update({
                        where: { id: existingGoogleAccount.id },
                        data: {
                            accessToken,
                            refreshToken: refreshToken || null,
                        },
                    });

                    return done(null, existingGoogleAccount.user);
                }

                let user = await prisma.user.findUnique({
                    where: { email },
                });

                if (!user) {
                    user = await prisma.user.create({
                        data: {
                            email,
                            role: "TALENT",
                            talentProfile: {
                                create: {
                                    fullName: profile.displayName || email.split("@")[0],
                                    skills: [],
                                },
                            },
                        },
                    });
                }

                await prisma.account.create({
                    data: {
                        userId: user.id,
                        provider: "GOOGLE",
                        providerId: profile.id,
                        accessToken,
                        refreshToken: refreshToken || null,
                    },
                });

                return done(null, user);
            } catch (error) {
                console.error("Google strategy error:", (error as Error).message);
                return done(error as Error);
            }
        }
    )
);