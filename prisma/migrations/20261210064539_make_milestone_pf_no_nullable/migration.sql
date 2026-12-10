/*
  Warnings:

  - You are about to alter the column `sbig_branch_id` on the `live_sp_mis` table. The data in that column could be lost. The data in that column will be cast from `VarChar(30)` to `UnsignedInt`.
  - You are about to alter the column `sbig_branch_id` on the `milestone_logs` table. The data in that column could be lost. The data in that column will be cast from `Int` to `UnsignedInt`.
  - You are about to alter the column `sbig_branch_id` on the `sp_exam` table. The data in that column could be lost. The data in that column will be cast from `Int` to `UnsignedInt`.

*/
-- AlterTable
ALTER TABLE `live_sp_mis` MODIFY `sbig_branch_id` INTEGER UNSIGNED NULL;

-- AlterTable
ALTER TABLE `milestone_logs` MODIFY `pf_no` VARCHAR(15) NULL,
    MODIFY `sbig_branch_id` INTEGER UNSIGNED NULL;

-- AlterTable
ALTER TABLE `sp_exam` MODIFY `sbig_branch_id` INTEGER UNSIGNED NULL;
