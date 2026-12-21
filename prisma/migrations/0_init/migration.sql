-- CreateTable
CREATE TABLE `bank_branches` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `bank_id` INTEGER UNSIGNED NOT NULL,
    `branch_code` VARCHAR(190) NOT NULL,
    `branch_name` VARCHAR(190) NOT NULL,
    `circle_code` VARCHAR(60) NULL,
    `circle_name` VARCHAR(255) NULL,
    `network` VARCHAR(60) NULL,
    `mod_code` VARCHAR(60) NULL,
    `module` VARCHAR(60) NULL,
    `zone` VARCHAR(255) NULL,
    `region` VARCHAR(255) NULL,
    `merged_branch_cd` VARCHAR(60) NULL,
    `pop_group` VARCHAR(60) NULL,
    `pop_desc` VARCHAR(255) NULL,
    `open_close` VARCHAR(60) NULL,
    `open_dt` VARCHAR(60) NULL,
    `state_code` VARCHAR(190) NULL,
    `state_desc` VARCHAR(255) NULL,
    `dist_code` VARCHAR(190) NULL,
    `dist_desc` VARCHAR(255) NULL,
    `address1` VARCHAR(255) NULL,
    `address2` VARCHAR(255) NULL,
    `address3` VARCHAR(255) NULL,
    `address4` VARCHAR(255) NULL,
    `pincode` VARCHAR(60) NULL,
    `std_code` VARCHAR(60) NULL,
    `phone` VARCHAR(60) NULL,
    `fax` VARCHAR(60) NULL,
    `micr_code` VARCHAR(60) NULL,
    `ifsc` VARCHAR(255) NULL,
    `center` VARCHAR(60) NULL,
    `email` VARCHAR(255) NULL,
    `branch_manager_name` VARCHAR(255) NULL,
    `rm_user_id` INTEGER UNSIGNED NULL,
    `sbig_branch_id` INTEGER UNSIGNED NULL,
    `imd_code` VARCHAR(20) NULL,
    `agreement_code` VARCHAR(20) NULL,
    `region_name` VARCHAR(190) NULL,
    `branch_manager_mobile` VARCHAR(255) NULL,
    `branch_manager_grade` VARCHAR(60) NULL,
    `office_type` VARCHAR(60) NULL,
    `active` VARCHAR(2) NULL DEFAULT 'Y',
    `circle` VARCHAR(255) NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) ON UPDATE CURRENT_TIMESTAMP(0),

    INDEX `bank_branches_bank_id_is_active_idx`(`bank_id`, `is_active`),
    INDEX `bank_branches_branch_code_index`(`branch_code`),
    INDEX `bank_branches_circle_code_foreign`(`circle_code`),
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
    `updated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) ON UPDATE CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `bank_email_domains_domain_key`(`domain`),
    INDEX `bank_email_domains_bank_id_is_active_idx`(`bank_id`, `is_active`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `banks` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `bank_name` VARCHAR(255) NOT NULL,
    `bank_code` VARCHAR(50) NOT NULL,
    `domain` VARCHAR(50) NULL,
    `address` TEXT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) ON UPDATE CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `banks_bank_code_key`(`bank_code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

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
    `updated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) ON UPDATE CURRENT_TIMESTAMP(0),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `exam_centers` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `center` VARCHAR(190) NOT NULL,
    `district` VARCHAR(190) NULL,
    `state` VARCHAR(190) NULL,
    `pincode` VARCHAR(10) NULL,
    `is_active` VARCHAR(20) NULL,
    `center_type` VARCHAR(50) NULL,
    `address_line_1` VARCHAR(255) NULL,
    `address_line_2` VARCHAR(255) NULL,
    `address_line_3` VARCHAR(255) NULL,
    `created_at` DATETIME(0) NULL,
    `updated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) ON UPDATE CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `exam_centers_center_key`(`center`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `exam_language` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `language` VARCHAR(50) NULL,
    `created_at` DATETIME(0) NULL,
    `updated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) ON UPDATE CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `exam_language_language_unique`(`language`),
    INDEX `exam_language_language_index`(`language`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `fresh_training_report` (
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
    `updated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) ON UPDATE CURRENT_TIMESTAMP(0),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `iii_dump` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `sp_form_id` INTEGER NULL,
    `IRDA_URN` VARCHAR(30) NULL,
    `sponsorship_date` DATE NULL,
    `name_initial` VARCHAR(12) NULL,
    `candidate_name` VARCHAR(70) NULL,
    `father_name` VARCHAR(70) NULL,
    `fresh_renewal` VARCHAR(10) NULL,
    `category` VARCHAR(20) NULL,
    `current_house_number` VARCHAR(150) NULL,
    `current_street` VARCHAR(150) NULL,
    `current_town` VARCHAR(100) NULL,
    `current_state` VARCHAR(50) NULL,
    `current_district` VARCHAR(50) NULL,
    `current_pincode` VARCHAR(10) NULL,
    `permanent_house_number` VARCHAR(150) NULL,
    `permanent_street` VARCHAR(150) NULL,
    `permanent_town` VARCHAR(100) NULL,
    `permanent_state` VARCHAR(50) NULL,
    `permanent_district` VARCHAR(50) NULL,
    `permanent_pincode` VARCHAR(10) NULL,
    `area` VARCHAR(20) NULL,
    `qualification` VARCHAR(100) NULL,
    `date_of_birth` DATE NULL,
    `sex` VARCHAR(10) NULL,
    `phone_no` VARCHAR(15) NULL,
    `mobile_no` VARCHAR(15) NULL,
    `email_id` VARCHAR(80) NULL,
    `contact_person_email_id` VARCHAR(80) NULL,
    `pan` VARCHAR(20) NULL,
    `voter_id` VARCHAR(30) NULL,
    `driving_license_no` VARCHAR(30) NULL,
    `passport_no` VARCHAR(30) NULL,
    `photo_id_card` VARCHAR(30) NULL,
    `training_transaction_date` DATE NULL,
    `training_transaction_id` VARCHAR(33) NULL,
    `training_payment` INTEGER NULL DEFAULT 0,
    `login_id` VARCHAR(150) NULL,
    `pwd` TEXT NULL,
    `selected_training_hours` VARCHAR(3) NULL,
    `completed_training_hours` VARCHAR(3) NULL,
    `training_language` VARCHAR(20) NULL,
    `training_mode` VARCHAR(20) NULL,
    `training_start_date` DATE NULL,
    `training_end_date` DATE NULL,
    `tcc_gen_date` DATE NULL,
    `tcc_expiry_date` DATE NULL,
    `training_certificate_no` VARCHAR(30) NULL,
    `training_status` VARCHAR(30) NULL,
    `cor_validity_date` DATE NULL,
    `exam_transaction_date` DATE NULL,
    `exam_transaction_id` VARCHAR(30) NULL,
    `exam_payment` INTEGER NULL DEFAULT 0,
    `exam_language` VARCHAR(30) NULL,
    `exam_batch_no` VARCHAR(50) NULL,
    `exam_center_location` VARCHAR(70) NULL,
    `exam_enrollment_no` VARCHAR(30) NULL,
    `exam_date` DATE NULL,
    `exam_time` TIME(0) NULL,
    `exam_result_date` DATE NULL,
    `exam_marks` VARCHAR(3) NULL,
    `insurer_ref_no` VARCHAR(50) NULL,
    `insurer_type` VARCHAR(40) NULL,
    `insurer` VARCHAR(30) NULL,
    `application_status` VARCHAR(50) NULL,
    `insurer_payment_mode` VARCHAR(30) NULL,
    `aadhaar_no` VARCHAR(20) NULL,
    `cor_type` VARCHAR(20) NULL,
    `scheduling_mode` VARCHAR(30) NULL,
    `branch_code` VARCHAR(10) NULL,
    `branch_name` VARCHAR(100) NULL,
    `exam_result_status` VARCHAR(30) NULL,
    `status_detail` VARCHAR(100) NULL,
    `cor_no` VARCHAR(30) NULL,
    `cor_gen_date` DATE NULL,
    `cert_valid_from` DATE NULL,
    `cert_valid_till` DATE NULL,
    `party_id` VARCHAR(30) NULL,
    `party_id_gen_date` DATE NULL,
    `live_sp_br_code` VARCHAR(10) NULL,
    `live_sp_pf` VARCHAR(15) NULL,
    `live_sp_code` VARCHAR(15) NULL,
    `created_at` DATETIME(0) NULL,
    `updated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) ON UPDATE CURRENT_TIMESTAMP(0),

    INDEX `iii_dump_pan_index`(`pan`),
    UNIQUE INDEX `unique_pan_urn`(`pan`, `IRDA_URN`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `live_sp_mis` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `pan_hrms` VARCHAR(20) NULL,
    `pf_hrms` VARCHAR(20) NULL,
    `sp_code` VARCHAR(20) NULL,
    `branch_code_hrms` VARCHAR(20) NULL,
    `sbig_branch_id` INTEGER UNSIGNED NULL,
    `joining_dt` DATE NULL,
    `spon_date` DATE NULL,
    `employer_name` VARCHAR(100) NULL,
    `mdm_party_id` VARCHAR(30) NULL,
    `created_at` DATETIME(0) NULL,
    `updated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) ON UPDATE CURRENT_TIMESTAMP(0),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `milestone_logs` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `pf_no` VARCHAR(15) NULL,
    `sp_user_id` INTEGER NULL,
    `employee_id` VARCHAR(30) NULL,
    `sp_form_id` INTEGER UNSIGNED NULL,
    `pan` VARCHAR(20) NULL,
    `urn` VARCHAR(40) NULL,
    `insurer_type` VARCHAR(20) NULL,
    `branch_id` INTEGER NULL,
    `sbig_branch_id` INTEGER UNSIGNED NULL,
    `sponsorship_date` DATE NULL,
    `registration_request` DATETIME(0) NULL,
    `account_create` DATETIME(0) NULL,
    `account_discard` DATETIME(0) NULL,
    `form_submit` DATETIME(0) NULL,
    `form_approve` DATETIME(0) NULL,
    `form_delete` DATETIME(0) NULL,
    `sp_delete` DATETIME(0) NULL,
    `urn_generate` DATETIME(0) NULL,
    `training_payment` DATETIME(0) NULL,
    `training_start` DATETIME(0) NULL,
    `training_complete` DATETIME(0) NULL,
    `exam_form_submit` DATETIME(0) NULL,
    `exam_payment` DATETIME(0) NULL,
    `batchid_generate` DATETIME(0) NULL,
    `exam_confirm` DATETIME(0) NULL,
    `exam_date` DATETIME(0) NULL,
    `exam_pass` DATETIME(0) NULL,
    `exam_fail` DATETIME(0) NULL,
    `cor_no_generate` DATETIME(0) NULL,
    `party_id_generate` DATETIME(0) NULL,
    `created_at` DATETIME(0) NULL,
    `updated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) ON UPDATE CURRENT_TIMESTAMP(0),

    INDEX `idx_pan`(`pan`),
    INDEX `idx_milestone_sp_employee`(`sp_user_id`, `employee_id`),
    UNIQUE INDEX `uniq_pan_urn`(`pan`, `urn`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `rrb_registrations` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `bank_id` INTEGER UNSIGNED NOT NULL,
    `branch_id` INTEGER UNSIGNED NULL,
    `user_type` ENUM('SP_EMPLOYEE', 'LICENSING_USER', 'SALES_OPERATIONS_EXECUTIVE', 'SALES_SUPPORT_EXECUTIVE', 'REGIONAL_MANAGER') NOT NULL,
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
    `updated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) ON UPDATE CURRENT_TIMESTAMP(0),

    INDEX `rrb_registrations_bank_id_email_status_idx`(`bank_id`, `email`, `status`),
    INDEX `rrb_registrations_branch_id_idx`(`branch_id`),
    INDEX `rrb_registrations_employee_id_idx`(`employee_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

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
    `updated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) ON UPDATE CURRENT_TIMESTAMP(0),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `rrb_users` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `bank_id` INTEGER UNSIGNED NOT NULL,
    `branch_id` INTEGER UNSIGNED NULL,
    `employee_id` VARCHAR(100) NULL,
    `employee_name` VARCHAR(255) NULL,
    `user_name` VARCHAR(255) NULL,
    `first_name` VARCHAR(190) NULL,
    `middle_name` VARCHAR(190) NULL,
    `last_name` VARCHAR(190) NULL,
    `position` VARCHAR(190) NULL,
    `rm_at_enroll` VARCHAR(20) NULL,
    `pf_number` VARCHAR(190) NULL,
    `pan_no` VARCHAR(190) NULL,
    `date_of_birth` DATE NULL,
    `gender` VARCHAR(30) NULL,
    `mobile_no` VARCHAR(30) NULL,
    `email` VARCHAR(190) NOT NULL,
    `otp` VARCHAR(20) NULL,
    `otp_expires_at` TIMESTAMP(0) NULL,
    `otp_retry` INTEGER NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `sp_status` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `last_login_time` DATETIME(0) NULL,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) ON UPDATE CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `rrb_users_mobile_no_key`(`mobile_no`),
    UNIQUE INDEX `rrb_users_email_key`(`email`),
    INDEX `rrb_users_bank_id_branch_id_is_active_idx`(`bank_id`, `branch_id`, `is_active`),
    INDEX `rrb_users_user_name_index`(`user_name`),
    INDEX `rrb_users_pf_number_index`(`pf_number`),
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
    `updated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) ON UPDATE CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `rrb_auth_sessions_token_hash_key`(`token_hash`),
    INDEX `rrb_auth_sessions_rrb_user_id_revoked_at_expires_at_idx`(`rrb_user_id`, `revoked_at`, `expires_at`),
    INDEX `rrb_auth_sessions_expires_at_idx`(`expires_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sales_support_users_map` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `sso_user_id` INTEGER UNSIGNED NOT NULL,
    `sbi_branch_id` INTEGER UNSIGNED NULL,
    `sbig_branch_id` INTEGER UNSIGNED NOT NULL,
    `type` VARCHAR(190) NULL,
    `created_at` DATETIME(0) NULL,
    `updated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) ON UPDATE CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `sales_support_users_map_sbig_branch_id_key`(`sbig_branch_id`),
    INDEX `sales_support_users_map_sso_user_id_index`(`sso_user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sbig_branches` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `branch_name` VARCHAR(190) NULL,
    `region` VARCHAR(20) NULL,
    `created_at` DATETIME(0) NULL,
    `updated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) ON UPDATE CURRENT_TIMESTAMP(0),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sp_details` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `sp_form_id` INTEGER UNSIGNED NOT NULL,
    `title` VARCHAR(10) NULL,
    `first_name` VARCHAR(50) NULL,
    `middle_name` VARCHAR(50) NULL,
    `last_name` VARCHAR(50) NULL,
    `dob` DATE NULL,
    `birth_place` VARCHAR(100) NULL,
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
    `perm_house_no` VARCHAR(50) NULL,
    `perm_street` VARCHAR(50) NULL,
    `perm_city` VARCHAR(50) NULL,
    `perm_state` VARCHAR(50) NULL,
    `perm_district` VARCHAR(50) NULL,
    `perm_pincode` VARCHAR(10) NULL,
    `perm_contact_no` VARCHAR(20) NULL,
    `perm_mobile` VARCHAR(20) NULL,
    `perm_email` VARCHAR(100) NULL,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) ON UPDATE CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `sp_details_sp_form_id_key`(`sp_form_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sp_discrepancies` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `discrepancy` TEXT NULL,
    `updated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) ON UPDATE CURRENT_TIMESTAMP(0),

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
    `updated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) ON UPDATE CURRENT_TIMESTAMP(0),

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
    `updated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) ON UPDATE CURRENT_TIMESTAMP(0),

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
    `pan` VARCHAR(10) NULL,
    `composite_or_general` VARCHAR(15) NULL,
    `area_of_operations` VARCHAR(20) NULL,
    `exam_center_location` VARCHAR(100) NULL,
    `exam_language` VARCHAR(30) NULL,
    `training_payment` BOOLEAN NULL,
    `training_complete` BOOLEAN NULL,
    `training_start_date` DATE NULL,
    `training_end_date` DATE NULL,
    `training_hrs_selected` TINYINT UNSIGNED NULL,
    `training_hrs_completed` TINYINT UNSIGNED NULL,
    `training_status` VARCHAR(30) NULL,
    `urn` VARCHAR(30) NULL,
    `sp_language_id` INTEGER UNSIGNED NULL,
    `preferred_language_id` INTEGER UNSIGNED NULL,
    `exam_date_1` DATE NULL,
    `exam_date_2` DATE NULL,
    `exam_date_3` DATE NULL,
    `exam_end_date` DATE NULL,
    `exam_appeared_date` DATE NULL,
    `pre_select_location_id` INTEGER UNSIGNED NULL,
    `preferred_location_id` INTEGER UNSIGNED NULL,
    `sp_remarks` VARCHAR(220) NULL,
    `payment_mode` VARCHAR(10) NULL,
    `exam_status` VARCHAR(60) NULL,
    `sbig_branch_id` INTEGER UNSIGNED NULL,
    `exam_enrollment_no` VARCHAR(30) NULL,
    `examination_batch_no` VARCHAR(30) NULL,
    `batch_id` VARCHAR(30) NULL,
    `batch_id_gen_date` DATE NULL,
    `exam_result_date` DATE NULL,
    `exam_result` VARCHAR(30) NULL,
    `score_card_reg_no` VARCHAR(30) NULL,
    `exam_marks` INTEGER NULL,
    `req_received_date` DATE NULL,
    `req_user_type` VARCHAR(10) NULL,
    `req_user_id` INTEGER NULL,
    `exam_rej_date` DATE NULL,
    `exam_rej_sso` INTEGER NULL,
    `exam_rej_reason` VARCHAR(30) NULL,
    `exam_appr_date` DATE NULL,
    `exam_appr_sso` INTEGER NULL,
    `exam_appr_status` VARCHAR(10) NULL,
    `sp_edit_sso` INTEGER NULL,
    `sp_appr_sso` INTEGER NULL,
    `sp_appr_date` DATE NULL,
    `date_shared_with_spoc` DATE NULL,
    `date_received_from_spoc` DATE NULL,
    `batch_sso_id` INTEGER NULL,
    `application_status` VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
    `discrepancy_count` INTEGER UNSIGNED NOT NULL DEFAULT 0,
    `sp_update_date` DATETIME(0) NULL,
    `soe_update_date` DATETIME(0) NULL,
    `rm_update_date` DATETIME(0) NULL,
    `ho_approve_date` DATETIME(0) NULL,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) ON UPDATE CURRENT_TIMESTAMP(0),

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
    `updated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) ON UPDATE CURRENT_TIMESTAMP(0),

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
    `updated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) ON UPDATE CURRENT_TIMESTAMP(0),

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
    `updated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) ON UPDATE CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `sso_roles_role_code_key`(`role_code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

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
    `updated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) ON UPDATE CURRENT_TIMESTAMP(0),

    INDEX `sso_users_employee_id_idx`(`employee_id`),
    UNIQUE INDEX `sso_users_bank_id_email_key`(`bank_id`, `email`),
    UNIQUE INDEX `sso_users_bank_id_employee_id_key`(`bank_id`, `employee_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `bank_branches` ADD CONSTRAINT `bank_branches_bank_id_fkey` FOREIGN KEY (`bank_id`) REFERENCES `banks`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `bank_email_domains` ADD CONSTRAINT `bank_email_domains_bank_id_fkey` FOREIGN KEY (`bank_id`) REFERENCES `banks`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `milestone_logs` ADD CONSTRAINT `milestone_logs_sp_form_id_fkey` FOREIGN KEY (`sp_form_id`) REFERENCES `sp_form`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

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
ALTER TABLE `sales_support_users_map` ADD CONSTRAINT `sales_support_users_map_sso_user_id_fkey` FOREIGN KEY (`sso_user_id`) REFERENCES `sso_users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sales_support_users_map` ADD CONSTRAINT `sales_support_users_map_sbig_branch_id_fkey` FOREIGN KEY (`sbig_branch_id`) REFERENCES `sbig_branches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sp_details` ADD CONSTRAINT `sp_details_sp_form_id_fkey` FOREIGN KEY (`sp_form_id`) REFERENCES `sp_form`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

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
ALTER TABLE `sso_users` ADD CONSTRAINT `sso_users_role_id_fkey` FOREIGN KEY (`role_id`) REFERENCES `sso_roles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
