-- CreateTable
CREATE TABLE `sales_support_users_map` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `sso_user_id` INTEGER UNSIGNED NOT NULL,
    `sbi_branch_id` INTEGER UNSIGNED NULL,
    `sbig_branch_id` INTEGER UNSIGNED NOT NULL,
    `type` VARCHAR(190) NULL,
    `created_at` DATETIME(0) NULL,
    `updated_at` DATETIME(0) NULL,

    UNIQUE INDEX `sales_support_users_map_sbig_branch_id_key`(`sbig_branch_id`),
    INDEX `sales_support_users_map_sso_user_id_index`(`sso_user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `sales_support_users_map` ADD CONSTRAINT `sales_support_users_map_sso_user_id_fkey` FOREIGN KEY (`sso_user_id`) REFERENCES `sso_users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sales_support_users_map` ADD CONSTRAINT `sales_support_users_map_sbig_branch_id_fkey` FOREIGN KEY (`sbig_branch_id`) REFERENCES `sbig_branches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
