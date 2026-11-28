/*
  Warnings:

  - A unique constraint covering the columns `[created_by_user_id]` on the table `sp_form` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `created_by_user_id` to the `sp_form` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `sp_form` ADD COLUMN `created_by_user_id` INTEGER UNSIGNED NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX `sp_form_created_by_user_id_key` ON `sp_form`(`created_by_user_id`);

-- AddForeignKey
ALTER TABLE `sp_form` ADD CONSTRAINT `sp_form_created_by_user_id_fkey` FOREIGN KEY (`created_by_user_id`) REFERENCES `rrb_users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
