-- CreateEnum
CREATE TYPE "RecordStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "ArticleStatus" AS ENUM ('AVAILABLE', 'IN_USE', 'MAINTENANCE', 'RESERVED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionEnum" ADD VALUE 'PERM_ARTICLE_ALL';
ALTER TYPE "PermissionEnum" ADD VALUE 'PERM_ARTICLE_CREATE';
ALTER TYPE "PermissionEnum" ADD VALUE 'PERM_ARTICLE_READ';
ALTER TYPE "PermissionEnum" ADD VALUE 'PERM_ARTICLE_UPDATE';
ALTER TYPE "PermissionEnum" ADD VALUE 'PERM_ARTICLE_DELETE';
ALTER TYPE "PermissionEnum" ADD VALUE 'PERM_LOCATION_ALL';
ALTER TYPE "PermissionEnum" ADD VALUE 'PERM_LOCATION_CREATE';
ALTER TYPE "PermissionEnum" ADD VALUE 'PERM_LOCATION_READ';
ALTER TYPE "PermissionEnum" ADD VALUE 'PERM_LOCATION_UPDATE';
ALTER TYPE "PermissionEnum" ADD VALUE 'PERM_LOCATION_DELETE';
ALTER TYPE "PermissionEnum" ADD VALUE 'PERM_TRANSFER_ALL';
ALTER TYPE "PermissionEnum" ADD VALUE 'PERM_TRANSFER_CREATE';
ALTER TYPE "PermissionEnum" ADD VALUE 'PERM_TRANSFER_READ';
ALTER TYPE "PermissionEnum" ADD VALUE 'PERM_CATALOG_ALL';
ALTER TYPE "PermissionEnum" ADD VALUE 'PERM_CATALOG_CREATE';
ALTER TYPE "PermissionEnum" ADD VALUE 'PERM_CATALOG_READ';
ALTER TYPE "PermissionEnum" ADD VALUE 'PERM_CATALOG_UPDATE';
ALTER TYPE "PermissionEnum" ADD VALUE 'PERM_CATALOG_DELETE';

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "first_name" TEXT,
ADD COLUMN     "last_name" TEXT,
ADD COLUMN     "status" "RecordStatus" NOT NULL DEFAULT 'ACTIVE';

-- CreateTable
CREATE TABLE "brands" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "brands_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categories" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tool_groups" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "tool_groups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tool_types" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "group_id" TEXT NOT NULL,

    CONSTRAINT "tool_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "impact_types" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "impact_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "power_sources" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "power_sources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "locations" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "primary_contact" TEXT NOT NULL DEFAULT '',
    "opened_at" DATE,
    "address" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "locations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "articles" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "name" TEXT NOT NULL,
    "model_number" TEXT,
    "catalog_number" TEXT,
    "description" TEXT,
    "purchase_date" DATE,
    "vendor" TEXT NOT NULL DEFAULT '',
    "invoice_number" TEXT NOT NULL DEFAULT '',
    "status" "ArticleStatus" NOT NULL DEFAULT 'AVAILABLE',
    "brand_id" TEXT,
    "category_id" TEXT NOT NULL,
    "tool_group_id" TEXT,
    "tool_type_id" TEXT,
    "impact_type_id" TEXT,
    "power_source_id" TEXT,
    "image_file_id" TEXT,

    CONSTRAINT "articles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "article_stock" (
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "article_id" TEXT NOT NULL,
    "location_id" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "article_stock_pkey" PRIMARY KEY ("article_id","location_id")
);

-- CreateTable
CREATE TABLE "article_serial_numbers" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "serial_number" TEXT NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "article_id" TEXT NOT NULL,
    "location_id" TEXT,

    CONSTRAINT "article_serial_numbers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transfers" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "quantity" INTEGER NOT NULL,
    "transfer_date" DATE NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "article_id" TEXT NOT NULL,
    "from_location_id" TEXT NOT NULL,
    "to_location_id" TEXT NOT NULL,
    "created_by_id" TEXT NOT NULL,

    CONSTRAINT "transfers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "article_prefills" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "name" TEXT NOT NULL,
    "model_number" TEXT NOT NULL DEFAULT '',
    "catalog_number" TEXT NOT NULL DEFAULT '',
    "serial_number_hint" TEXT NOT NULL DEFAULT '',
    "image_path" TEXT NOT NULL DEFAULT '',
    "status" "RecordStatus" NOT NULL DEFAULT 'ACTIVE',
    "brand_id" TEXT,
    "category_id" TEXT,
    "default_location_id" TEXT,
    "tool_group_id" TEXT,
    "tool_type_id" TEXT,
    "impact_type_id" TEXT,
    "power_source_id" TEXT,

    CONSTRAINT "article_prefills_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "brands_code_key" ON "brands"("code");

-- CreateIndex
CREATE UNIQUE INDEX "categories_code_key" ON "categories"("code");

-- CreateIndex
CREATE UNIQUE INDEX "tool_groups_code_key" ON "tool_groups"("code");

-- CreateIndex
CREATE UNIQUE INDEX "tool_types_code_key" ON "tool_types"("code");

-- CreateIndex
CREATE INDEX "tool_types_group_id_idx" ON "tool_types"("group_id");

-- CreateIndex
CREATE UNIQUE INDEX "impact_types_code_key" ON "impact_types"("code");

-- CreateIndex
CREATE UNIQUE INDEX "power_sources_code_key" ON "power_sources"("code");

-- CreateIndex
CREATE UNIQUE INDEX "locations_code_key" ON "locations"("code");

-- CreateIndex
CREATE INDEX "articles_category_id_idx" ON "articles"("category_id");

-- CreateIndex
CREATE INDEX "articles_brand_id_idx" ON "articles"("brand_id");

-- CreateIndex
CREATE INDEX "articles_tool_group_id_idx" ON "articles"("tool_group_id");

-- CreateIndex
CREATE INDEX "articles_tool_type_id_idx" ON "articles"("tool_type_id");

-- CreateIndex
CREATE INDEX "articles_status_idx" ON "articles"("status");

-- CreateIndex
CREATE INDEX "article_stock_location_id_idx" ON "article_stock"("location_id");

-- CreateIndex
CREATE INDEX "article_serial_numbers_serial_number_idx" ON "article_serial_numbers"("serial_number");

-- CreateIndex
CREATE INDEX "article_serial_numbers_location_id_idx" ON "article_serial_numbers"("location_id");

-- CreateIndex
CREATE UNIQUE INDEX "article_serial_numbers_article_id_serial_number_key" ON "article_serial_numbers"("article_id", "serial_number");

-- CreateIndex
CREATE INDEX "transfers_article_id_idx" ON "transfers"("article_id");

-- CreateIndex
CREATE INDEX "transfers_from_location_id_idx" ON "transfers"("from_location_id");

-- CreateIndex
CREATE INDEX "transfers_to_location_id_idx" ON "transfers"("to_location_id");

-- CreateIndex
CREATE INDEX "transfers_transfer_date_idx" ON "transfers"("transfer_date");

-- CreateIndex
CREATE INDEX "article_prefills_brand_id_model_number_idx" ON "article_prefills"("brand_id", "model_number");

-- AddForeignKey
ALTER TABLE "tool_types" ADD CONSTRAINT "tool_types_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "tool_groups"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "articles" ADD CONSTRAINT "articles_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "articles" ADD CONSTRAINT "articles_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "articles" ADD CONSTRAINT "articles_tool_group_id_fkey" FOREIGN KEY ("tool_group_id") REFERENCES "tool_groups"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "articles" ADD CONSTRAINT "articles_tool_type_id_fkey" FOREIGN KEY ("tool_type_id") REFERENCES "tool_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "articles" ADD CONSTRAINT "articles_impact_type_id_fkey" FOREIGN KEY ("impact_type_id") REFERENCES "impact_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "articles" ADD CONSTRAINT "articles_power_source_id_fkey" FOREIGN KEY ("power_source_id") REFERENCES "power_sources"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "articles" ADD CONSTRAINT "articles_image_file_id_fkey" FOREIGN KEY ("image_file_id") REFERENCES "files"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "article_stock" ADD CONSTRAINT "article_stock_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "articles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "article_stock" ADD CONSTRAINT "article_stock_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "article_serial_numbers" ADD CONSTRAINT "article_serial_numbers_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "articles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "article_serial_numbers" ADD CONSTRAINT "article_serial_numbers_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "articles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_from_location_id_fkey" FOREIGN KEY ("from_location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_to_location_id_fkey" FOREIGN KEY ("to_location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "article_prefills" ADD CONSTRAINT "article_prefills_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "article_prefills" ADD CONSTRAINT "article_prefills_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "article_prefills" ADD CONSTRAINT "article_prefills_default_location_id_fkey" FOREIGN KEY ("default_location_id") REFERENCES "locations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "article_prefills" ADD CONSTRAINT "article_prefills_tool_group_id_fkey" FOREIGN KEY ("tool_group_id") REFERENCES "tool_groups"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "article_prefills" ADD CONSTRAINT "article_prefills_tool_type_id_fkey" FOREIGN KEY ("tool_type_id") REFERENCES "tool_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "article_prefills" ADD CONSTRAINT "article_prefills_impact_type_id_fkey" FOREIGN KEY ("impact_type_id") REFERENCES "impact_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "article_prefills" ADD CONSTRAINT "article_prefills_power_source_id_fkey" FOREIGN KEY ("power_source_id") REFERENCES "power_sources"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Integrity rules Prisma cannot express in the schema
ALTER TABLE "article_stock" ADD CONSTRAINT "article_stock_quantity_non_negative" CHECK ("quantity" >= 0);
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_quantity_positive" CHECK ("quantity" > 0);
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_locations_differ" CHECK ("from_location_id" <> "to_location_id");
