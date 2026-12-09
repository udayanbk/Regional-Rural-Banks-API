/*
  Warnings:

  - You are about to drop the column `sbi_gi_branch` on the `bank_branches` table. All the data in the column will be lost.
  - You are about to alter the column `branch_name` on the `bank_branches` table. The data in that column could be lost. The data in that column will be cast from `VarChar(255)` to `VarChar(190)`.
  - You are about to alter the column `network` on the `bank_branches` table. The data in that column could be lost. The data in that column will be cast from `VarChar(255)` to `VarChar(60)`.

*/
-- AlterTable
ALTER TABLE `bank_branches` DROP COLUMN `sbi_gi_branch`,
    ADD COLUMN `active` VARCHAR(2) NULL DEFAULT 'Y',
    ADD COLUMN `address1` VARCHAR(255) NULL,
    ADD COLUMN `address2` VARCHAR(255) NULL,
    ADD COLUMN `address3` VARCHAR(255) NULL,
    ADD COLUMN `address4` VARCHAR(255) NULL,
    ADD COLUMN `agreement_code` VARCHAR(20) NULL,
    ADD COLUMN `branch_manager_grade` VARCHAR(60) NULL,
    ADD COLUMN `branch_manager_mobile` VARCHAR(255) NULL,
    ADD COLUMN `branch_manager_name` VARCHAR(255) NULL,
    ADD COLUMN `center` VARCHAR(60) NULL,
    ADD COLUMN `circle_code` VARCHAR(60) NULL,
    ADD COLUMN `circle_name` VARCHAR(255) NULL,
    ADD COLUMN `dist_code` VARCHAR(190) NULL,
    ADD COLUMN `dist_desc` VARCHAR(255) NULL,
    ADD COLUMN `email` VARCHAR(255) NULL,
    ADD COLUMN `fax` VARCHAR(60) NULL,
    ADD COLUMN `ifsc` VARCHAR(255) NULL,
    ADD COLUMN `imd_code` VARCHAR(20) NULL,
    ADD COLUMN `merged_branch_cd` VARCHAR(60) NULL,
    ADD COLUMN `micr_code` VARCHAR(60) NULL,
    ADD COLUMN `mod_code` VARCHAR(60) NULL,
    ADD COLUMN `module` VARCHAR(60) NULL,
    ADD COLUMN `office_type` VARCHAR(60) NULL,
    ADD COLUMN `open_close` VARCHAR(60) NULL,
    ADD COLUMN `open_dt` VARCHAR(60) NULL,
    ADD COLUMN `phone` VARCHAR(60) NULL,
    ADD COLUMN `pincode` VARCHAR(60) NULL,
    ADD COLUMN `pop_desc` VARCHAR(255) NULL,
    ADD COLUMN `pop_group` VARCHAR(60) NULL,
    ADD COLUMN `region_name` VARCHAR(190) NULL,
    ADD COLUMN `rm_user_id` INTEGER UNSIGNED NULL,
    ADD COLUMN `sbig_branch_id` INTEGER UNSIGNED NULL,
    ADD COLUMN `state_code` VARCHAR(190) NULL,
    ADD COLUMN `state_desc` VARCHAR(255) NULL,
    ADD COLUMN `std_code` VARCHAR(60) NULL,
    MODIFY `branch_code` VARCHAR(190) NOT NULL,
    MODIFY `branch_name` VARCHAR(190) NOT NULL,
    MODIFY `network` VARCHAR(60) NULL;

-- CreateIndex
CREATE INDEX `bank_branches_branch_code_index` ON `bank_branches`(`branch_code`);

-- CreateIndex
CREATE INDEX `bank_branches_circle_code_foreign` ON `bank_branches`(`circle_code`);
