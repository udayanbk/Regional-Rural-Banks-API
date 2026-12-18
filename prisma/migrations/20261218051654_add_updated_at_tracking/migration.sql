
-- Add updated_at to authentication session tables

ALTER TABLE `rrb_auth_sessions`
ADD COLUMN `updated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0);

ALTER TABLE `sso_auth_sessions`
ADD COLUMN `updated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0);

-- Add updated_at to SP discrepancy master

ALTER TABLE `sp_discrepancies`
ADD COLUMN `updated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0);


-- =====================================================
-- AUTOMATIC updated_at TRIGGERS
-- 26 tables: BEFORE INSERT + BEFORE UPDATE
-- =====================================================

-- bank_branches
CREATE TRIGGER `trg_bi_bank_branches_updated_at`
BEFORE INSERT ON `bank_branches`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

CREATE TRIGGER `trg_bu_bank_branches_updated_at`
BEFORE UPDATE ON `bank_branches`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

-- bank_email_domains
CREATE TRIGGER `trg_bi_bank_email_domains_updated_at`
BEFORE INSERT ON `bank_email_domains`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

CREATE TRIGGER `trg_bu_bank_email_domains_updated_at`
BEFORE UPDATE ON `bank_email_domains`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

-- banks
CREATE TRIGGER `trg_bi_banks_updated_at`
BEFORE INSERT ON `banks`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

CREATE TRIGGER `trg_bu_banks_updated_at`
BEFORE UPDATE ON `banks`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

-- cor_dump
CREATE TRIGGER `trg_bi_cor_dump_updated_at`
BEFORE INSERT ON `cor_dump`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

CREATE TRIGGER `trg_bu_cor_dump_updated_at`
BEFORE UPDATE ON `cor_dump`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

-- discrepancy_details
CREATE TRIGGER `trg_bi_discrepancy_details_updated_at`
BEFORE INSERT ON `discrepancy_details`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

CREATE TRIGGER `trg_bu_discrepancy_details_updated_at`
BEFORE UPDATE ON `discrepancy_details`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

-- exam_centers
CREATE TRIGGER `trg_bi_exam_centers_updated_at`
BEFORE INSERT ON `exam_centers`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

CREATE TRIGGER `trg_bu_exam_centers_updated_at`
BEFORE UPDATE ON `exam_centers`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

-- exam_language
CREATE TRIGGER `trg_bi_exam_language_updated_at`
BEFORE INSERT ON `exam_language`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

CREATE TRIGGER `trg_bu_exam_language_updated_at`
BEFORE UPDATE ON `exam_language`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

-- fresh_training_report
CREATE TRIGGER `trg_bi_fresh_training_report_updated_at`
BEFORE INSERT ON `fresh_training_report`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

CREATE TRIGGER `trg_bu_fresh_training_report_updated_at`
BEFORE UPDATE ON `fresh_training_report`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

-- iii_dump
CREATE TRIGGER `trg_bi_iii_dump_updated_at`
BEFORE INSERT ON `iii_dump`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

CREATE TRIGGER `trg_bu_iii_dump_updated_at`
BEFORE UPDATE ON `iii_dump`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

-- live_sp_mis
CREATE TRIGGER `trg_bi_live_sp_mis_updated_at`
BEFORE INSERT ON `live_sp_mis`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

CREATE TRIGGER `trg_bu_live_sp_mis_updated_at`
BEFORE UPDATE ON `live_sp_mis`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

-- milestone_logs
CREATE TRIGGER `trg_bi_milestone_logs_updated_at`
BEFORE INSERT ON `milestone_logs`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

CREATE TRIGGER `trg_bu_milestone_logs_updated_at`
BEFORE UPDATE ON `milestone_logs`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

-- rrb_registrations
CREATE TRIGGER `trg_bi_rrb_registrations_updated_at`
BEFORE INSERT ON `rrb_registrations`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

CREATE TRIGGER `trg_bu_rrb_registrations_updated_at`
BEFORE UPDATE ON `rrb_registrations`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

-- training_renewal_report
CREATE TRIGGER `trg_bi_training_renewal_report_updated_at`
BEFORE INSERT ON `training_renewal_report`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

CREATE TRIGGER `trg_bu_training_renewal_report_updated_at`
BEFORE UPDATE ON `training_renewal_report`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

-- rrb_users
CREATE TRIGGER `trg_bi_rrb_users_updated_at`
BEFORE INSERT ON `rrb_users`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

CREATE TRIGGER `trg_bu_rrb_users_updated_at`
BEFORE UPDATE ON `rrb_users`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

-- rrb_auth_sessions
CREATE TRIGGER `trg_bi_rrb_auth_sessions_updated_at`
BEFORE INSERT ON `rrb_auth_sessions`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

CREATE TRIGGER `trg_bu_rrb_auth_sessions_updated_at`
BEFORE UPDATE ON `rrb_auth_sessions`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

-- sales_support_users_map
CREATE TRIGGER `trg_bi_sales_support_users_map_updated_at`
BEFORE INSERT ON `sales_support_users_map`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

CREATE TRIGGER `trg_bu_sales_support_users_map_updated_at`
BEFORE UPDATE ON `sales_support_users_map`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

-- sbig_branches
CREATE TRIGGER `trg_bi_sbig_branches_updated_at`
BEFORE INSERT ON `sbig_branches`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

CREATE TRIGGER `trg_bu_sbig_branches_updated_at`
BEFORE UPDATE ON `sbig_branches`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

-- sp_details
CREATE TRIGGER `trg_bi_sp_details_updated_at`
BEFORE INSERT ON `sp_details`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

CREATE TRIGGER `trg_bu_sp_details_updated_at`
BEFORE UPDATE ON `sp_details`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

-- sp_discrepancies
CREATE TRIGGER `trg_bi_sp_discrepancies_updated_at`
BEFORE INSERT ON `sp_discrepancies`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

CREATE TRIGGER `trg_bu_sp_discrepancies_updated_at`
BEFORE UPDATE ON `sp_discrepancies`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

-- sp_exam
CREATE TRIGGER `trg_bi_sp_exam_updated_at`
BEFORE INSERT ON `sp_exam`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

CREATE TRIGGER `trg_bu_sp_exam_updated_at`
BEFORE UPDATE ON `sp_exam`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

-- sp_form_documents
CREATE TRIGGER `trg_bi_sp_form_documents_updated_at`
BEFORE INSERT ON `sp_form_documents`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

CREATE TRIGGER `trg_bu_sp_form_documents_updated_at`
BEFORE UPDATE ON `sp_form_documents`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

-- sp_form
CREATE TRIGGER `trg_bi_sp_form_updated_at`
BEFORE INSERT ON `sp_form`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

CREATE TRIGGER `trg_bu_sp_form_updated_at`
BEFORE UPDATE ON `sp_form`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

-- sso_auth_sessions
CREATE TRIGGER `trg_bi_sso_auth_sessions_updated_at`
BEFORE INSERT ON `sso_auth_sessions`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

CREATE TRIGGER `trg_bu_sso_auth_sessions_updated_at`
BEFORE UPDATE ON `sso_auth_sessions`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

-- sso_registrations
CREATE TRIGGER `trg_bi_sso_registrations_updated_at`
BEFORE INSERT ON `sso_registrations`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

CREATE TRIGGER `trg_bu_sso_registrations_updated_at`
BEFORE UPDATE ON `sso_registrations`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

-- sso_roles
CREATE TRIGGER `trg_bi_sso_roles_updated_at`
BEFORE INSERT ON `sso_roles`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

CREATE TRIGGER `trg_bu_sso_roles_updated_at`
BEFORE UPDATE ON `sso_roles`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

-- sso_users
CREATE TRIGGER `trg_bi_sso_users_updated_at`
BEFORE INSERT ON `sso_users`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);

CREATE TRIGGER `trg_bu_sso_users_updated_at`
BEFORE UPDATE ON `sso_users`
FOR EACH ROW SET NEW.`updated_at` = CURRENT_TIMESTAMP(0);
