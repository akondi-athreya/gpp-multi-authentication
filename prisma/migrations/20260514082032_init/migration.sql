-- CreateEnum
CREATE TYPE "Role" AS ENUM ('TALENT', 'COMPANY', 'INVESTOR', 'ADMIN');

-- CreateEnum
CREATE TYPE "Provider" AS ENUM ('GOOGLE', 'GITHUB', 'LINKEDIN', 'EMAIL');

-- CreateTable
CREATE TABLE users (
    "id" TEXT NOT NULL,
    email TEXT NOT NULL,
    "passwordHash" TEXT,
    role "Role" NOT NULL DEFAULT 'TALENT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT users_pkey PRIMARY KEY (id)
);

-- CreateTable
CREATE TABLE auth_providers (
    id TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    provider "Provider" NOT NULL,
    "providerId" TEXT NOT NULL,
    "accessToken" TEXT NOT NULL,
    "refreshToken" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT auth_providers_pkey PRIMARY KEY (id)
);

-- CreateTable
CREATE TABLE talents (
    id TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    headline TEXT,
    bio TEXT,
    skills TEXT[],
    experience JSONB,
    education JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT talents_pkey PRIMARY KEY (id)
);

-- CreateTable
CREATE TABLE companies (
    id TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    name TEXT NOT NULL,
    logo TEXT,
    description TEXT,
    industry TEXT,
    size TEXT,
    website TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT companies_pkey PRIMARY KEY (id)
);

-- CreateTable
CREATE TABLE investors (
    id TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "firmName" TEXT,
    "investmentFocus" TEXT,
    bio TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT investors_pkey PRIMARY KEY (id)
);

-- CreateIndex
CREATE UNIQUE INDEX users_email_key ON users(email);

-- CreateIndex
CREATE UNIQUE INDEX auth_providers_provider_providerId_key ON auth_providers(provider, "providerId");

-- CreateIndex
CREATE UNIQUE INDEX auth_providers_userId_provider_key ON auth_providers("userId", provider);

-- CreateIndex
CREATE UNIQUE INDEX talents_userId_key ON talents("userId");

-- CreateIndex
CREATE UNIQUE INDEX companies_userId_key ON companies("userId");

-- CreateIndex
CREATE UNIQUE INDEX investors_userId_key ON investors("userId");

-- AddForeignKey
ALTER TABLE auth_providers ADD CONSTRAINT auth_providers_userId_fkey FOREIGN KEY ("userId") REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE talents ADD CONSTRAINT talents_userId_fkey FOREIGN KEY ("userId") REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE companies ADD CONSTRAINT companies_userId_fkey FOREIGN KEY ("userId") REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE investors ADD CONSTRAINT investors_userId_fkey FOREIGN KEY ("userId") REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE;
