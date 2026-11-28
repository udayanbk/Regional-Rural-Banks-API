-- CreateTable
CREATE TABLE `sp_form_documents` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `sp_form_id` INTEGER UNSIGNED NULL,
    `document_type` VARCHAR(190) NULL,
    `mime_type` VARCHAR(190) NULL,
    `file_name` VARCHAR(190) NULL,
    `actual_file_name` VARCHAR(190) NULL,
    `created_at` DATETIME(0) NULL,
    `updated_at` DATETIME(0) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
