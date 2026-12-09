-- CreateTable
CREATE TABLE `bank_branches` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `bank_id` INTEGER UNSIGNED NOT NULL,
    `branch_code` VARCHAR(100) NOT NULL,
    `branch_name` VARCHAR(255) NOT NULL,
    `network` VARCHAR(255) NULL,
    `zone` VARCHAR(255) NULL,
    `region` VARCHAR(255) NULL,
    `sbi_gi_branch` VARCHAR(255) NULL,
    `circle` VARCHAR(255) NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` DATETIME(0) NOT NULL,

    INDEX `bank_branches_bank_id_is_active_idx`(`bank_id`, `is_active`),
    UNIQUE INDEX `bank_branches_bank_id_branch_code_key`(`bank_id`, `branch_code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `bank_email_domains` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `bank_id` INTEGER UNSIGNED NOT NULL,
    `domain` VARCHAR(255) NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` DATETIME(0) NOT NULL,

    UNIQUE INDEX `bank_email_domains_domain_key`(`domain`),
    INDEX `bank_email_domains_bank_id_is_active_idx`(`bank_id`, `is_active`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `banks` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `bank_name` VARCHAR(255) NOT NULL,
    `bank_code` VARCHAR(50) NOT NULL,
    `address` TEXT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` DATETIME(0) NOT NULL,

    UNIQUE INDEX `banks_bank_code_key`(`bank_code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `exam_centers` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `region` VARCHAR(190) NULL,
    `state` VARCHAR(190) NULL,
    `center` VARCHAR(190) NULL,
    `created_at` DATETIME(0) NULL,
    `updated_at` DATETIME(0) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `exam_language` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `language` VARCHAR(190) NULL,
    `created_at` DATETIME(0) NULL,
    `updated_at` DATETIME(0) NULL,

    INDEX `exam_language_language_index`(`language`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `rrb_registrations` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `bank_id` INTEGER UNSIGNED NOT NULL,
    `branch_id` INTEGER UNSIGNED NULL,
    `user_type` ENUM('SP_EMPLOYEE', 'LICENSING_USER', 'SALES_SUPPORT_OFFICER', 'REGIONAL_MANAGER') NOT NULL,
    `employee_id` VARCHAR(100) NULL,
    `employee_name` VARCHAR(255) NULL,
    `position` VARCHAR(190) NULL,
    `date_of_birth` DATE NULL,
    `gender` VARCHAR(30) NULL,
    `mobile_no` VARCHAR(30) NULL,
    `email` VARCHAR(190) NOT NULL,
    `status` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    `reject_reason` TEXT NULL,
    `approved_reject_date` DATETIME(0) NULL,
    `approved_reject_user_id` INTEGER UNSIGNED NULL,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` DATETIME(0) NOT NULL,

    INDEX `rrb_registrations_bank_id_email_status_idx`(`bank_id`, `email`, `status`),
    INDEX `rrb_registrations_branch_id_idx`(`branch_id`),
    INDEX `rrb_registrations_employee_id_idx`(`employee_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `rrb_users` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `bank_id` INTEGER UNSIGNED NOT NULL,
    `branch_id` INTEGER UNSIGNED NULL,
    `employee_id` VARCHAR(100) NULL,
    `employee_name` VARCHAR(255) NULL,
    `position` VARCHAR(190) NULL,
    `date_of_birth` DATE NULL,
    `gender` VARCHAR(30) NULL,
    `mobile_no` VARCHAR(30) NULL,
    `email` VARCHAR(190) NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `last_login_time` DATETIME(0) NULL,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` DATETIME(0) NOT NULL,

    UNIQUE INDEX `rrb_users_mobile_no_key`(`mobile_no`),
    UNIQUE INDEX `rrb_users_email_key`(`email`),
    INDEX `rrb_users_bank_id_branch_id_is_active_idx`(`bank_id`, `branch_id`, `is_active`),
    UNIQUE INDEX `rrb_users_bank_id_employee_id_key`(`bank_id`, `employee_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `rrb_auth_sessions` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `rrb_user_id` INTEGER UNSIGNED NOT NULL,
    `token_hash` CHAR(64) NOT NULL,
    `expires_at` DATETIME(0) NOT NULL,
    `revoked_at` DATETIME(0) NULL,
    `last_used_at` DATETIME(0) NULL,
    `ip_address` VARCHAR(45) NULL,
    `user_agent` VARCHAR(512) NULL,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `rrb_auth_sessions_token_hash_key`(`token_hash`),
    INDEX `rrb_auth_sessions_rrb_user_id_revoked_at_expires_at_idx`(`rrb_user_id`, `revoked_at`, `expires_at`),
    INDEX `rrb_auth_sessions_expires_at_idx`(`expires_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sbig_branches` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `branch_name` VARCHAR(190) NULL,
    `region` VARCHAR(20) NULL,
    `created_at` DATETIME(0) NULL,
    `updated_at` DATETIME(0) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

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
    `discrepancy_id` VARCHAR(255) NULL,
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

-- CreateTable
CREATE TABLE `sp_form` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `application_number` VARCHAR(50) NULL,
    `created_by_user_id` INTEGER UNSIGNED NOT NULL,
    `candidate_name` VARCHAR(150) NULL,
    `rrb_sp_number` VARCHAR(100) NULL,
    `cust_email` VARCHAR(100) NULL,
    `second_email` VARCHAR(100) NULL,
    `branch_id` INTEGER UNSIGNED NULL,
    `cif_no` VARCHAR(100) NULL,
    `mobile_no` VARCHAR(20) NULL,
    `place` VARCHAR(100) NULL,
    `step_1_date` DATE NULL,
    `corp_agent_name` VARCHAR(100) NULL,
    `contact_person_emailid` VARCHAR(100) NULL,
    `title` VARCHAR(10) NULL,
    `first_name` VARCHAR(50) NULL,
    `middle_name` VARCHAR(50) NULL,
    `last_name` VARCHAR(50) NULL,
    `dob` DATE NULL,
    `birth_place` VARCHAR(100) NULL,
    `pan` VARCHAR(10) NULL,
    `gender` VARCHAR(20) NULL,
    `caste_category` VARCHAR(20) NULL,
    `nationality` VARCHAR(100) NULL,
    `education` VARCHAR(30) NULL,
    `roll_no` VARCHAR(50) NULL,
    `board` VARCHAR(100) NULL,
    `month_of_passing` VARCHAR(15) NULL,
    `year_of_passing` VARCHAR(5) NULL,
    `profession` VARCHAR(100) NULL,
    `other_qualification` VARCHAR(100) NULL,
    `comm_house_no` VARCHAR(50) NULL,
    `comm_street` VARCHAR(50) NULL,
    `comm_city` VARCHAR(50) NULL,
    `comm_state` VARCHAR(50) NULL,
    `comm_district` VARCHAR(50) NULL,
    `comm_pincode` VARCHAR(10) NULL,
    `comm_contact_no` VARCHAR(20) NULL,
    `comm_mobile` VARCHAR(20) NULL,
    `comm_email` VARCHAR(100) NULL,
    `same_as_communication` BOOLEAN NULL,
    `discrepancy_count` INTEGER UNSIGNED NOT NULL DEFAULT 0,
    `perm_house_no` VARCHAR(50) NULL,
    `perm_street` VARCHAR(50) NULL,
    `perm_city` VARCHAR(50) NULL,
    `perm_state` VARCHAR(50) NULL,
    `perm_district` VARCHAR(50) NULL,
    `perm_pincode` VARCHAR(10) NULL,
    `perm_contact_no` VARCHAR(20) NULL,
    `perm_mobile` VARCHAR(20) NULL,
    `perm_email` VARCHAR(100) NULL,
    `composite_or_general` VARCHAR(15) NULL,
    `area_of_operations` VARCHAR(20) NULL,
    `exam_center_location` VARCHAR(100) NULL,
    `exam_language` VARCHAR(30) NULL,
    `application_status` VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
    `soe_update_date` DATETIME(0) NULL,
    `ho_approve_date` DATETIME(0) NULL,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` DATETIME(0) NOT NULL,

    UNIQUE INDEX `sp_form_application_number_key`(`application_number`),
    UNIQUE INDEX `sp_form_created_by_user_id_key`(`created_by_user_id`),
    INDEX `sp_form_branch_id_idx`(`branch_id`),
    INDEX `sp_form_application_status_idx`(`application_status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sso_auth_sessions` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `sso_user_id` INTEGER UNSIGNED NOT NULL,
    `token_hash` CHAR(64) NOT NULL,
    `expires_at` DATETIME(0) NOT NULL,
    `revoked_at` DATETIME(0) NULL,
    `last_used_at` DATETIME(0) NULL,
    `ip_address` VARCHAR(45) NULL,
    `user_agent` VARCHAR(512) NULL,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `sso_auth_sessions_token_hash_key`(`token_hash`),
    INDEX `sso_auth_sessions_sso_user_id_revoked_at_expires_at_idx`(`sso_user_id`, `revoked_at`, `expires_at`),
    INDEX `sso_auth_sessions_expires_at_idx`(`expires_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sso_registrations` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `employee_id` VARCHAR(100) NULL,
    `employee_name` VARCHAR(255) NOT NULL,
    `position` VARCHAR(190) NULL,
    `date_of_birth` DATE NULL,
    `gender` VARCHAR(30) NULL,
    `mobile_no` VARCHAR(30) NULL,
    `email` VARCHAR(190) NOT NULL,
    `status` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    `reject_reason` TEXT NULL,
    `approved_reject_date` DATETIME(0) NULL,
    `approved_reject_user_id` INTEGER UNSIGNED NULL,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` DATETIME(0) NOT NULL,

    INDEX `sso_registrations_email_status_idx`(`email`, `status`),
    INDEX `sso_registrations_employee_id_idx`(`employee_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sso_roles` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `role_code` VARCHAR(50) NOT NULL,
    `role_name` VARCHAR(150) NOT NULL,
    `description` TEXT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` DATETIME(0) NOT NULL,

    UNIQUE INDEX `sso_roles_role_code_key`(`role_code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sso_users` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `bank_id` INTEGER UNSIGNED NOT NULL,
    `branch_id` INTEGER UNSIGNED NULL,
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

    INDEX `sso_users_role_id_idx`(`role_id`),
    INDEX `sso_users_bank_id_branch_id_is_active_idx`(`bank_id`, `branch_id`, `is_active`),
    UNIQUE INDEX `sso_users_bank_id_email_key`(`bank_id`, `email`),
    UNIQUE INDEX `sso_users_bank_id_employee_id_key`(`bank_id`, `employee_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `bank_branches` ADD CONSTRAINT `bank_branches_bank_id_fkey` FOREIGN KEY (`bank_id`) REFERENCES `banks`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `bank_email_domains` ADD CONSTRAINT `bank_email_domains_bank_id_fkey` FOREIGN KEY (`bank_id`) REFERENCES `banks`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `rrb_registrations` ADD CONSTRAINT `rrb_registrations_bank_id_fkey` FOREIGN KEY (`bank_id`) REFERENCES `banks`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `rrb_registrations` ADD CONSTRAINT `rrb_registrations_branch_id_fkey` FOREIGN KEY (`branch_id`) REFERENCES `bank_branches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `rrb_users` ADD CONSTRAINT `rrb_users_bank_id_fkey` FOREIGN KEY (`bank_id`) REFERENCES `banks`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `rrb_users` ADD CONSTRAINT `rrb_users_branch_id_fkey` FOREIGN KEY (`branch_id`) REFERENCES `bank_branches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `rrb_auth_sessions` ADD CONSTRAINT `rrb_auth_sessions_rrb_user_id_fkey` FOREIGN KEY (`rrb_user_id`) REFERENCES `rrb_users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `discrepancy_details` ADD CONSTRAINT `discrepancy_details_sp_form_id_fkey` FOREIGN KEY (`sp_form_id`) REFERENCES `sp_form`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sp_form` ADD CONSTRAINT `sp_form_branch_id_fkey` FOREIGN KEY (`branch_id`) REFERENCES `bank_branches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sp_form` ADD CONSTRAINT `sp_form_created_by_user_id_fkey` FOREIGN KEY (`created_by_user_id`) REFERENCES `rrb_users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sso_auth_sessions` ADD CONSTRAINT `sso_auth_sessions_sso_user_id_fkey` FOREIGN KEY (`sso_user_id`) REFERENCES `sso_users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sso_users` ADD CONSTRAINT `sso_users_bank_id_fkey` FOREIGN KEY (`bank_id`) REFERENCES `banks`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sso_users` ADD CONSTRAINT `sso_users_branch_id_fkey` FOREIGN KEY (`branch_id`) REFERENCES `bank_branches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sso_users` ADD CONSTRAINT `sso_users_role_id_fkey` FOREIGN KEY (`role_id`) REFERENCES `sso_roles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
