CREATE TABLE `branch_circles` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `circle_code` VARCHAR(20) NOT NULL,
    `circle_name` VARCHAR(40) NOT NULL,
    `lho_name` VARCHAR(50) NULL,
    `lho_address` VARCHAR(120) NULL,
    `mobile_no` VARCHAR(20) NULL,
    `email` VARCHAR(100) NULL,
    `created_at` DATETIME(0) NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` DATETIME(0) NULL DEFAULT CURRENT_TIMESTAMP(0) ON UPDATE CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `branch_circles_circle_code_key` (`circle_code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;