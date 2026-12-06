import { PermissionEnum, PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { buildDatabaseUrl } from '../../src/prisma/database-url';

const adapter = new PrismaPg({
  connectionString: buildDatabaseUrl(),
});

const prisma = new PrismaClient({ adapter });

export async function seedPermissions() {
  return await prisma.permission.createMany({
    data: Object.values(PermissionEnum).map(permission => ({ permission })),
    skipDuplicates: true,
  });
}
