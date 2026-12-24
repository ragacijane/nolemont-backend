import { randomBytes } from 'crypto';
import {
  PermissionEnum,
  Prisma,
  PrismaClient,
  SerialNumberStatus,
} from '@prisma/client';
import * as argon2 from 'argon2';
import { CENTRAL_WAREHOUSE_ID } from '../../src/locations/locations.constants';
import articles from './data/articles.json';
import articlePrefills from './data/article-prefills.json';
import catalog from './data/catalog.json';
import users from './data/users.json';

const ROLES: Record<string, PermissionEnum[]> = {
  Administrator: [PermissionEnum.PERM_ALL],
  Menadžer: [
    PermissionEnum.PERM_ARTICLE_ALL,
    PermissionEnum.PERM_LOCATION_ALL,
    PermissionEnum.PERM_TRANSFER_ALL,
    PermissionEnum.PERM_CATALOG_ALL,
    PermissionEnum.PERM_FILE_CREATE,
    PermissionEnum.PERM_FILE_READ,
    PermissionEnum.PERM_USER_READ,
    PermissionEnum.PERM_ROLE_READ,
  ],
  Magacioner: [
    PermissionEnum.PERM_ARTICLE_CREATE,
    PermissionEnum.PERM_ARTICLE_READ,
    PermissionEnum.PERM_ARTICLE_UPDATE,
    PermissionEnum.PERM_LOCATION_READ,
    PermissionEnum.PERM_TRANSFER_ALL,
    PermissionEnum.PERM_CATALOG_READ,
    PermissionEnum.PERM_FILE_CREATE,
    PermissionEnum.PERM_FILE_READ,
  ],
  Pregled: [
    PermissionEnum.PERM_ARTICLE_READ,
    PermissionEnum.PERM_LOCATION_READ,
    PermissionEnum.PERM_TRANSFER_READ,
    PermissionEnum.PERM_CATALOG_READ,
    PermissionEnum.PERM_FILE_READ,
    PermissionEnum.PERM_USER_READ,
    PermissionEnum.PERM_ROLE_READ,
  ],
};

/**
 * Fills an empty warehouse once. As soon as any warehouse data exists it does
 * nothing, so restarts never undo what users changed or deleted.
 */
export async function seedInitialData(prisma: PrismaClient) {
  const existing = await Promise.all([
    prisma.brand.count(),
    prisma.category.count(),
    prisma.articlePrefill.count(),
    prisma.article.count(),
  ]);

  if (existing.some(count => count > 0)) {
    console.log('[seed] Warehouse data already exists, initial data skipped.');
    return;
  }

  await prisma.$transaction(
    async tx => {
      await seedCatalog(tx);
      await seedArticles(tx);
      await seedUsers(tx);
    },
    { timeout: 60_000 }
  );

  console.log(
    `[seed] Initial data ready: ${articles.length} articles, ${articlePrefills.length} prefills, ${users.length} users.`
  );
}

async function seedCatalog(tx: Prisma.TransactionClient) {
  await tx.brand.createMany({ data: catalog.brands });
  await tx.category.createMany({ data: catalog.categories });
  await tx.toolGroup.createMany({ data: catalog.toolGroups });
  await tx.toolType.createMany({ data: catalog.toolTypes });
  await tx.impactType.createMany({ data: catalog.impactTypes });
  await tx.powerSource.createMany({ data: catalog.powerSources });
  await tx.articlePrefill.createMany({ data: articlePrefills });
}

async function seedArticles(tx: Prisma.TransactionClient) {
  for (const article of articles) {
    const { quantity, serialNumbers, serialNumberStatus, ...data } = article;

    await tx.article.create({
      data: {
        ...data,
        purchaseDate: new Date(data.purchaseDate),
        serialTracked: serialNumbers.length > 0,
        Stock: { create: { locationId: CENTRAL_WAREHOUSE_ID, quantity } },
        SerialNumbers: {
          create: serialNumbers.map((serialNumber: string) => ({
            serialNumber,
            locationId: CENTRAL_WAREHOUSE_ID,
            status: serialNumberStatus as SerialNumberStatus,
          })),
        },
      },
    });
  }
}

/** The users cannot sign in until an administrator sets their password. */
async function seedUsers(tx: Prisma.TransactionClient) {
  const roleIds = new Map<string, string>();

  for (const [name, permissions] of Object.entries(ROLES)) {
    const role = await tx.role.upsert({
      where: { name },
      update: {},
      create: {
        name,
        Permissions: {
          connect: permissions.map(permission => ({ permission })),
        },
      },
    });

    roleIds.set(name, role.id);
  }

  for (const { role, ...user } of users) {
    const roleId = roleIds.get(role);

    if (!roleId) throw new Error(`Unknown role in users.json: ${role}`);

    await tx.user.upsert({
      where: { email: user.email },
      update: {},
      create: {
        ...user,
        name: `${user.firstName} ${user.lastName}`,
        password: await argon2.hash(randomBytes(32).toString('hex')),
        refreshToken: '',
        roleId,
      },
    });
  }
}
