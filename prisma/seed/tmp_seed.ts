import { Prisma, PrismaClient, SerialNumberStatus } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { CENTRAL_WAREHOUSE_ID } from '../../src/locations/locations.constants';
import { buildDatabaseUrl } from '../../src/prisma/database-url';
import inventory from './data/tmp-inventory.json';

/**
 * TEMPORARY test data for trying out the application. It is not part of the
 * regular seed; the deploy workflow runs it as a separate step. Before real use
 * remove this file, data/tmp-inventory.json, the npm script and that step:
 *
 *   npm run prisma:seed:tmp
 *
 * Tools come from the 2025 inventory list; the transfers, delivery notes and
 * the closed site are made up. Everything is added in one transaction and only
 * once, and existing data is not changed.
 */
type TmpArticle = {
  code: string;
  name: string;
  categoryId: string;
  brandId?: string;
  modelNumber?: string;
  toolGroupId?: string;
  toolTypeId?: string;
  impactTypeId?: string;
  powerSourceId?: string;
  purchaseDate?: string;
  vendor?: string;
  invoiceNumber?: string;
  unit?: string;
  quantity?: number;
  serialNumbers?: string[];
};

type TmpDelivery = {
  from: string;
  to: string;
  date: string;
  /** Missing when the transfers still wait for a delivery note. */
  deliveryNote?: {
    issuedAt: string;
    issuedBy: string;
    receivedBy: string;
    note?: string;
  };
  items: { code: string; quantity?: number; serialNumbers?: string[] }[];
};

type Tx = Prisma.TransactionClient;

const articles: TmpArticle[] = inventory.articles;
const deliveries: TmpDelivery[] = inventory.deliveries;

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: buildDatabaseUrl() }),
});

async function main() {
  const existing = await prisma.article.count({
    where: { code: { in: articles.map(article => article.code) } },
  });

  if (existing > 0) {
    console.log('[tmp-seed] Test data already exists, nothing was added.');
    return;
  }

  await prisma.$transaction(
    async tx => {
      await tx.brand.createMany({ data: inventory.brands });
      await tx.category.createMany({ data: inventory.categories });
      for (const article of articles) await createArticle(tx, article);

      const { closedAt, openedAt, ...site } = inventory.closedLocation;
      const closedSite = await tx.location.create({
        data: { ...site, openedAt: new Date(openedAt) },
      });

      const user = await tx.user.findFirstOrThrow({
        orderBy: { createdAt: 'asc' },
      });
      for (const delivery of deliveries) {
        await createDelivery(tx, delivery, user.id);
      }

      await tx.location.update({
        where: { id: closedSite.id },
        data: { closedAt: new Date(closedAt) },
      });

      for (const { code, serialNumber, note } of inventory.maintenance) {
        await tx.articleSerialNumber.updateMany({
          where: { serialNumber, Article: { code } },
          data: { status: SerialNumberStatus.MAINTENANCE, note },
        });
      }
    },
    { timeout: 60_000 }
  );

  console.log(
    `[tmp-seed] Added ${articles.length} articles and ${deliveries.length} deliveries.`
  );
}

/** Like in the application, every new article starts in the central warehouse. */
async function createArticle(tx: Tx, article: TmpArticle) {
  const { serialNumbers = [], quantity, purchaseDate, ...details } = article;
  // The catalog fills in the image and the tool type of a known model.
  const prefill =
    details.brandId && details.modelNumber
      ? await tx.articlePrefill.findFirst({
          where: {
            brandId: details.brandId,
            modelNumber: details.modelNumber,
          },
        })
      : null;

  await tx.article.create({
    data: {
      toolGroupId: prefill?.toolGroupId,
      toolTypeId: prefill?.toolTypeId,
      impactTypeId: prefill?.impactTypeId,
      powerSourceId: prefill?.powerSourceId,
      imagePath: prefill?.imagePath,
      ...details,
      purchaseDate: purchaseDate ? new Date(purchaseDate) : null,
      serialTracked: serialNumbers.length > 0,
      Stock: {
        create: {
          locationId: CENTRAL_WAREHOUSE_ID,
          quantity: quantity ?? serialNumbers.length,
        },
      },
      SerialNumbers: {
        create: serialNumbers.map(serialNumber => ({
          serialNumber,
          locationId: CENTRAL_WAREHOUSE_ID,
        })),
      },
    },
  });
}

async function createDelivery(tx: Tx, delivery: TmpDelivery, userId: string) {
  const [from, to] = await Promise.all(
    [delivery.from, delivery.to].map(code =>
      tx.location.findUniqueOrThrow({ where: { code } })
    )
  );
  const route = { fromLocationId: from.id, toLocationId: to.id };
  let deliveryNoteId: string | null = null;

  if (delivery.deliveryNote) {
    const issuedAt = new Date(delivery.deliveryNote.issuedAt);
    const year = issuedAt.getFullYear();
    const last = await tx.deliveryNote.aggregate({
      where: { year },
      _max: { sequence: true },
    });
    const note = await tx.deliveryNote.create({
      data: {
        ...delivery.deliveryNote,
        ...route,
        issuedAt,
        year,
        sequence: (last._max.sequence ?? 0) + 1,
        issuePlace: 'Beograd',
        createdById: userId,
      },
    });
    deliveryNoteId = note.id;
  }

  for (const { code, quantity, serialNumbers = [] } of delivery.items) {
    const article = await tx.article.findUniqueOrThrow({ where: { code } });
    const pieces = await tx.articleSerialNumber.findMany({
      where: {
        articleId: article.id,
        locationId: from.id,
        serialNumber: { in: serialNumbers },
      },
    });

    if (pieces.length !== serialNumbers.length) {
      throw new Error(`Missing pieces of ${code} at ${delivery.from}.`);
    }

    const moved = quantity ?? pieces.length;

    await tx.transfer.create({
      data: {
        ...route,
        articleId: article.id,
        quantity: moved,
        transferDate: new Date(delivery.date),
        createdById: userId,
        deliveryNoteId,
        SerialNumbers: {
          create: pieces.map(({ id }) => ({ serialNumberId: id })),
        },
      },
    });
    await tx.articleSerialNumber.updateMany({
      where: { id: { in: pieces.map(piece => piece.id) } },
      data: { locationId: to.id },
    });
    // The database rejects a negative quantity.
    await tx.articleStock.update({
      where: {
        articleId_locationId: { articleId: article.id, locationId: from.id },
      },
      data: { quantity: { decrement: moved } },
    });
    await tx.articleStock.upsert({
      where: {
        articleId_locationId: { articleId: article.id, locationId: to.id },
      },
      update: { quantity: { increment: moved } },
      create: { articleId: article.id, locationId: to.id, quantity: moved },
    });
  }
}

main()
  .catch(error => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
