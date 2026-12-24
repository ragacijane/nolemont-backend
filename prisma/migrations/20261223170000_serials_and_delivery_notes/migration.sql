-- CreateEnum
CREATE TYPE "SerialNumberStatus" AS ENUM ('AVAILABLE', 'MAINTENANCE', 'RESERVED');

-- DropForeignKey
ALTER TABLE "article_serial_numbers" DROP CONSTRAINT "article_serial_numbers_location_id_fkey";

-- DropIndex
DROP INDEX "articles_brand_id_idx";

-- DropIndex
DROP INDEX "articles_status_idx";

-- AlterTable
ALTER TABLE "article_serial_numbers" ADD COLUMN     "status" "SerialNumberStatus" NOT NULL DEFAULT 'AVAILABLE',
ALTER COLUMN "location_id" SET NOT NULL;

-- AlterTable
ALTER TABLE "articles" DROP COLUMN "status",
ADD COLUMN     "code" TEXT NOT NULL,
ADD COLUMN     "image_path" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "serial_tracked" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "unit" TEXT NOT NULL DEFAULT 'kom';

-- AlterTable
ALTER TABLE "transfers" ADD COLUMN     "delivery_note_id" TEXT;

-- DropEnum
DROP TYPE "ArticleStatus";

-- CreateTable
CREATE TABLE "transfer_serial_numbers" (
    "transfer_id" TEXT NOT NULL,
    "serial_number_id" TEXT NOT NULL,

    CONSTRAINT "transfer_serial_numbers_pkey" PRIMARY KEY ("transfer_id","serial_number_id")
);

-- CreateTable
CREATE TABLE "delivery_notes" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "sequence" INTEGER NOT NULL,
    "year" INTEGER NOT NULL,
    "issued_at" TIMESTAMP(3) NOT NULL,
    "issue_place" TEXT NOT NULL DEFAULT '',
    "issued_by" TEXT NOT NULL DEFAULT '',
    "received_by" TEXT NOT NULL DEFAULT '',
    "note" TEXT NOT NULL DEFAULT '',
    "from_location_id" TEXT NOT NULL,
    "to_location_id" TEXT NOT NULL,
    "created_by_id" TEXT NOT NULL,

    CONSTRAINT "delivery_notes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "transfer_serial_numbers_serial_number_id_idx" ON "transfer_serial_numbers"("serial_number_id");

-- CreateIndex
CREATE INDEX "delivery_notes_from_location_id_idx" ON "delivery_notes"("from_location_id");

-- CreateIndex
CREATE INDEX "delivery_notes_to_location_id_idx" ON "delivery_notes"("to_location_id");

-- CreateIndex
CREATE UNIQUE INDEX "delivery_notes_year_sequence_key" ON "delivery_notes"("year", "sequence");

-- CreateIndex
CREATE UNIQUE INDEX "articles_code_key" ON "articles"("code");

-- CreateIndex
CREATE UNIQUE INDEX "articles_brand_id_model_number_key" ON "articles"("brand_id", "model_number");

-- CreateIndex
CREATE INDEX "transfers_delivery_note_id_idx" ON "transfers"("delivery_note_id");

-- AddForeignKey
ALTER TABLE "article_serial_numbers" ADD CONSTRAINT "article_serial_numbers_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_delivery_note_id_fkey" FOREIGN KEY ("delivery_note_id") REFERENCES "delivery_notes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfer_serial_numbers" ADD CONSTRAINT "transfer_serial_numbers_transfer_id_fkey" FOREIGN KEY ("transfer_id") REFERENCES "transfers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfer_serial_numbers" ADD CONSTRAINT "transfer_serial_numbers_serial_number_id_fkey" FOREIGN KEY ("serial_number_id") REFERENCES "article_serial_numbers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delivery_notes" ADD CONSTRAINT "delivery_notes_from_location_id_fkey" FOREIGN KEY ("from_location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delivery_notes" ADD CONSTRAINT "delivery_notes_to_location_id_fkey" FOREIGN KEY ("to_location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delivery_notes" ADD CONSTRAINT "delivery_notes_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

