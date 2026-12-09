-- CreateTable
CREATE TABLE `cor_dump` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(80) NOT NULL,
    `pan` VARCHAR(20) NULL,
    `insurer_type` VARCHAR(20) NULL,
    `cor_no` VARCHAR(30) NULL,
    `certificate_issued_on` DATE NULL,
    `valid_from` DATE NULL,
    `valid_till` DATE NULL,
    `created_at` DATETIME(0) NULL,
    `updated_at` DATETIME(0) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
