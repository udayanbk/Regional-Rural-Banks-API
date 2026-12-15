/*
  Warnings:

  - You are about to alter the column `language` on the `exam_language` table. The data in that column could be lost. The data in that column will be cast from `VarChar(190)` to `VarChar(50)`.
  - A unique constraint covering the columns `[language]` on the table `exam_language` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE `exam_language` MODIFY `language` VARCHAR(50) NULL;

-- CreateIndex
CREATE UNIQUE INDEX `exam_language_language_unique` ON `exam_language`(`language`);
