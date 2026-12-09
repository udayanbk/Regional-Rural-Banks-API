/*
  Warnings:

  - You are about to drop the column `region` on the `exam_centers` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[center]` on the table `exam_centers` will be added. If there are existing duplicate values, this will fail.
  - Made the column `center` on table `exam_centers` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE `exam_centers` DROP COLUMN `region`,
    ADD COLUMN `address_line_1` VARCHAR(255) NULL,
    ADD COLUMN `address_line_2` VARCHAR(255) NULL,
    ADD COLUMN `address_line_3` VARCHAR(255) NULL,
    ADD COLUMN `center_type` VARCHAR(50) NULL,
    ADD COLUMN `district` VARCHAR(190) NULL,
    ADD COLUMN `is_active` VARCHAR(20) NULL,
    ADD COLUMN `pincode` VARCHAR(10) NULL,
    MODIFY `center` VARCHAR(190) NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX `exam_centers_center_key` ON `exam_centers`(`center`);
