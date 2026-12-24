import { PermissionEnum, PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';
import { seedPermissions } from './seed_permissions';
import { seedInitialData } from './seed_initial_data';
import { seedLocations } from './seed_locations';
import { PrismaPg } from '@prisma/adapter-pg';
import { buildDatabaseUrl } from '../../src/prisma/database-url';

import {
  createAdminRole,
  createInvoiceRole,
  createWorkerRole,
} from './seed_roles';

const adapter = new PrismaPg({
  connectionString: buildDatabaseUrl(),
});

const prisma = new PrismaClient({ adapter });
const SUPER_ADMIN_ROLE_NAME = 'SUPER_ADMIN';

async function main() {
  await seedPermissions();
  await createAdminRole();
  await createWorkerRole();
  await createInvoiceRole();
  await seedSuperAdmin();
  await seedLocations();
  await seedInitialData(prisma);
}

async function seedSuperAdmin() {
  const email = process.env.SUPERADMIN_EMAIL ?? 'superadmin@test.com';
  const password = process.env.SUPERADMIN_PASSWORD ?? 'Test1234!';
  const name = process.env.SUPERADMIN_NAME ?? 'Super Admin';
  const hashedPassword = await argon2.hash(password);

  const superAdminRole = await prisma.role.upsert({
    where: { name: SUPER_ADMIN_ROLE_NAME },
    update: {
      Permissions: {
        set: [{ permission: PermissionEnum.PERM_ALL }],
      },
    },
    create: {
      name: SUPER_ADMIN_ROLE_NAME,
      Permissions: {
        connect: [{ permission: PermissionEnum.PERM_ALL }],
      },
    },
    include: {
      Permissions: true,
    },
  });

  const superAdminUser = await prisma.user.upsert({
    where: { email },
    update: {
      name,
      password: hashedPassword,
      roleId: superAdminRole.id,
    },
    create: {
      name,
      email,
      password: hashedPassword,
      roleId: superAdminRole.id,
      refreshToken: '',
    },
  });

  console.log(
    `[seed] Super admin ready for ${superAdminUser.email} with role ${superAdminRole.name}.`
  );
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
