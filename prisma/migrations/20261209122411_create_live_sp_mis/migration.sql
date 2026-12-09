-- CreateTable
CREATE TABLE `live_sp_mis` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `pan_hrms` VARCHAR(20) NULL,
    `pf_hrms` VARCHAR(20) NULL,
    `sp_code` VARCHAR(20) NULL,
    `branch_code_hrms` VARCHAR(20) NULL,
    `sbi_gi_branch` VARCHAR(30) NULL,
    `joining_dt` DATE NULL,
    `spon_date` DATE NULL,
    `employer_name` VARCHAR(100) NULL,
    `mdm_party_id` VARCHAR(30) NULL,
    `created_at` DATETIME(0) NULL,
    `updated_at` DATETIME(0) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
