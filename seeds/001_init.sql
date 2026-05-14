INSERT INTO users (id, email, "passwordHash", role, "createdAt", "updatedAt")
VALUES
  (gen_random_uuid()::text, 'admin@example.com', '$2b$12$TZZH.eYModny6ZnNBRZwDu4yJR1kPO4p79ILx9Xbue5/P9swK7mLe', 'ADMIN', NOW(), NOW()),
  (gen_random_uuid()::text, 'user@example.com', '$2b$12$WFXYCR3tEOKaFpdsThRRteluZVx0WbpVzSKRaR7NxpP6omN3Sr05O', 'TALENT', NOW(), NOW())
ON CONFLICT (email) DO NOTHING;

INSERT INTO talents (id, "userId", "fullName", skills, "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, u.id, 'Regular User', ARRAY[]::TEXT[], NOW(), NOW()
FROM users u
WHERE u.email = 'user@example.com'
  AND NOT EXISTS (SELECT 1 FROM talents t WHERE t."userId" = u.id);

INSERT INTO talents (id, "userId", "fullName", skills, "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, u.id, 'Admin User', ARRAY[]::TEXT[], NOW(), NOW()
FROM users u
WHERE u.email = 'admin@example.com'
  AND NOT EXISTS (SELECT 1 FROM talents t WHERE t."userId" = u.id);
