-- AlterTable
ALTER TABLE `sp_form` ADD COLUMN `discrepancy_count` INTEGER UNSIGNED NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE `sp_discrepancies` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `discrepancy` TEXT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `discrepancy_details` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `up_flag` VARCHAR(1) NULL,
    `sp_form_id` INTEGER UNSIGNED NULL,
    `sp_reference_id` VARCHAR(20) NULL,
    `sp_pf_no` VARCHAR(15) NULL,
    `discrepancy_count` INTEGER UNSIGNED NULL,
    `discrepancy_id` VARCHAR(50) NULL,
    `discrepancy` TEXT NULL,
    `licensing_id` INTEGER NULL,
    `discrepancy_date` DATE NULL,
    `first_submit_date` DATE NULL,
    `date_sp_doc_submit` DATE NULL,
    `date_sso_doc_update` DATE NULL,
    `reject_count` INTEGER NULL,
    `reject_date` DATE NULL,
    `update_by` VARCHAR(5) NULL,
    `user_id` INTEGER NULL,
    `sp_update_date` DATE NULL,
    `rm_update_date` DATE NULL,
    `soe_update_date` DATE NULL,
    `ho_approve_date` DATE NULL,
    `status` VARCHAR(60) NULL,
    `final_status` VARCHAR(60) NULL,
    `created_at` DATETIME(0) NULL,
    `updated_at` DATETIME(0) NULL,

    INDEX `discrepancy_details_sp_form_id_idx`(`sp_form_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `discrepancy_details` ADD CONSTRAINT `discrepancy_details_sp_form_id_fkey` FOREIGN KEY (`sp_form_id`) REFERENCES `sp_form`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

INSERT INTO `sp_discrepancies` (`id`, `discrepancy`) VALUES
(1, 'Required ID card'),
(2, 'ID card sign should be match with app form'),
(3, 'Required PAN card'),
(4, 'PAN card sign mismatch with application form,Required declaration'),
(5, 'Sign should be available on PAN'),
(6, 'Required HSC or above education proof'),
(7, 'Required first page of ID card'),
(8, 'Required Second page of ID card'),
(9, 'Required Clear image of ID card'),
(10, 'Required Clear image of PAN card'),
(11, 'Required Clear image of education proof'),
(12, 'Required Clear image of address proof'),
(13, 'Required passport-size photo'),
(14, 'Cap,Goggles,spaces not allowed, Upload proper photo'),
(15, 'If ID card is not available, required candidate details on SBI bank letter head with candidate Photo,BM sign & stamp'),
(16, 'If PAN card is not available, required Digi locker PAN Soft copy'),
(17, 'If Education proof is not available, required educational details on SBI bank letter head with BM sign & stamp'),
(18, 'Required Mass aadhar card'),
(19, 'Required both pages of address proof'),
(20, 'Required Mass Aadhar card, voter ID,driving license,electicity bill or rationing card as address proof'),
(21, 'Kindly upload proper Image of Signature'),
(22, 'Others - Please refer comment mentioned in the box below');