/*
  Warnings:

  - You are about to drop the column `id_number` on the `sp_form` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE `sp_form`
CHANGE COLUMN `id_number` `rrb_sp_number` VARCHAR(100) NULL;
UPDATE `sp_form` AS sf
INNER JOIN `rrb_users` AS ru
  ON ru.`id` = sf.`created_by_user_id`
SET sf.`rrb_sp_number` = ru.`employee_id`;
