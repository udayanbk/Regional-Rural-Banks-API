/*
  Warnings:

  - You are about to drop the `ssouser` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE `sales_support_users_map` DROP FOREIGN KEY `sales_support_users_map_sso_user_id_fkey`;

-- DropForeignKey
ALTER TABLE `sso_auth_sessions` DROP FOREIGN KEY `sso_auth_sessions_sso_user_id_fkey`;

-- DropForeignKey
ALTER TABLE `ssouser` DROP FOREIGN KEY `SsoUser_bank_id_fkey`;

-- DropForeignKey
ALTER TABLE `ssouser` DROP FOREIGN KEY `SsoUser_role_id_fkey`;

-- DropTable
DROP TABLE `ssouser`;

-- CreateTable
CREATE TABLE `sso_users` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `bank_id` INTEGER UNSIGNED NOT NULL,
    `role_id` INTEGER UNSIGNED NOT NULL,
    `employee_id` VARCHAR(100) NULL,
    `employee_name` VARCHAR(255) NULL,
    `position` VARCHAR(190) NULL,
    `date_of_birth` DATE NULL,
    `gender` VARCHAR(30) NULL,
    `mobile_no` VARCHAR(30) NULL,
    `email` VARCHAR(190) NOT NULL,
    `password_hash` VARCHAR(255) NOT NULL,
    `must_change_password` BOOLEAN NOT NULL DEFAULT true,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `last_login_time` DATETIME(0) NULL,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` DATETIME(0) NOT NULL,

    INDEX `sso_users_employee_id_idx`(`employee_id`),
    UNIQUE INDEX `sso_users_bank_id_email_key`(`bank_id`, `email`),
    UNIQUE INDEX `sso_users_bank_id_employee_id_key`(`bank_id`, `employee_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `sales_support_users_map` ADD CONSTRAINT `sales_support_users_map_sso_user_id_fkey` FOREIGN KEY (`sso_user_id`) REFERENCES `sso_users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sso_auth_sessions` ADD CONSTRAINT `sso_auth_sessions_sso_user_id_fkey` FOREIGN KEY (`sso_user_id`) REFERENCES `sso_users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sso_users` ADD CONSTRAINT `sso_users_bank_id_fkey` FOREIGN KEY (`bank_id`) REFERENCES `banks`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sso_users` ADD CONSTRAINT `sso_users_role_id_fkey` FOREIGN KEY (`role_id`) REFERENCES `sso_roles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
