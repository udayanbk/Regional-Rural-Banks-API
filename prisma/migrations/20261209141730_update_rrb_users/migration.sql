-- AlterTable
ALTER TABLE `rrb_users` ADD COLUMN `first_name` VARCHAR(190) NULL,
    ADD COLUMN `last_name` VARCHAR(190) NULL,
    ADD COLUMN `middle_name` VARCHAR(190) NULL,
    ADD COLUMN `otp` VARCHAR(20) NULL,
    ADD COLUMN `otp_expires_at` TIMESTAMP(0) NULL,
    ADD COLUMN `otp_retry` INTEGER NULL,
    ADD COLUMN `pan_no` VARCHAR(190) NULL,
    ADD COLUMN `pf_number` VARCHAR(190) NULL,
    ADD COLUMN `rm_at_enroll` VARCHAR(20) NULL,
    ADD COLUMN `sp_status` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    ADD COLUMN `user_name` VARCHAR(255) NULL;

-- CreateIndex
CREATE INDEX `rrb_users_user_name_index` ON `rrb_users`(`user_name`);

-- CreateIndex
CREATE INDEX `rrb_users_pf_number_index` ON `rrb_users`(`pf_number`);
