import { PermissionEnum, PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { buildDatabaseUrl } from '../../src/prisma/database-url';

const adapter = new PrismaPg({
  connectionString: buildDatabaseUrl(),
});

const prisma = new PrismaClient({ adapter });

export async function createAdminRole() {
  return await prisma.role.upsert({
    where: { name: 'admin' },
    update: {
      Permissions: {
        set: [{ permission: PermissionEnum.PERM_ALL }],
      },
    },
    create: {
      name: 'admin',
      Permissions: {
        connect: [{ permission: PermissionEnum.PERM_ALL }],
      },
    },
  });
}

export async function createWorkerRole() {
  return await prisma.role.upsert({
    where: { name: 'worker' },
    update: {
      Permissions: {
        set: [
          { permission: PermissionEnum.PERM_USER_READ },
          { permission: PermissionEnum.PERM_ROLE_READ },
        ],
      },
    },
    create: {
      name: 'worker',
      Permissions: {
        connect: [
          { permission: PermissionEnum.PERM_USER_READ },
          { permission: PermissionEnum.PERM_ROLE_READ },
        ],
      },
    },
  });
}
export async function createInvoiceRole() {
  return await prisma.role.upsert({
    where: { name: 'invoice' },
    update: {
      Permissions: {
        set: [
          { permission: PermissionEnum.PERM_USER_CREATE },
          { permission: PermissionEnum.PERM_USER_READ },
          { permission: PermissionEnum.PERM_USER_UPDATE },
          { permission: PermissionEnum.PERM_ROLE_READ },
        ],
      },
    },
    create: {
      name: 'invoice',
      Permissions: {
        connect: [
          { permission: PermissionEnum.PERM_USER_CREATE },
          { permission: PermissionEnum.PERM_USER_READ },
          { permission: PermissionEnum.PERM_USER_UPDATE },
          { permission: PermissionEnum.PERM_ROLE_READ },
        ],
      },
    },
  });
}
