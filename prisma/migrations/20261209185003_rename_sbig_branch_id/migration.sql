/*
  Warnings:

  - You are about to drop the column `sbi_gi_branch` on the `live_sp_mis` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE `live_sp_mis` DROP COLUMN `sbi_gi_branch`,
    ADD COLUMN `sbig_branch_id` VARCHAR(30) NULL;
