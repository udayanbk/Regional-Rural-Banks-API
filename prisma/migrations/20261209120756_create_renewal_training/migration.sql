-- CreateTable
CREATE TABLE `training_renewal_report` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `tra_urn` VARCHAR(30) NULL,
    `pan` VARCHAR(11) NULL,
    `hrs_sel` INTEGER NULL,
    `hrs_comp` INTEGER NULL,
    `insurer_type` VARCHAR(15) NULL,
    `ref_id` VARCHAR(15) NULL,
    `transaction_dt` DATE NULL,
    `comp_dt` DATE NULL,
    `tcc_gen_dt` DATE NULL,
    `expiry_dt` DATE NULL,
    `train_id` VARCHAR(255) NULL,
    `created_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
