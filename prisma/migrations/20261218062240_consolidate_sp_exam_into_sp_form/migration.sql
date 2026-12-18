/*
  Warnings:

  - You are about to drop the column `birth_place` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `board` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `caste_category` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `comm_city` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `comm_contact_no` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `comm_district` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `comm_email` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `comm_house_no` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `comm_mobile` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `comm_pincode` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `comm_state` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `comm_street` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `dob` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `education` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `first_name` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `gender` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `last_name` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `middle_name` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `month_of_passing` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `nationality` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `other_qualification` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `perm_city` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `perm_contact_no` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `perm_district` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `perm_email` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `perm_house_no` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `perm_mobile` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `perm_pincode` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `perm_state` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `perm_street` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `profession` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `roll_no` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `same_as_communication` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `title` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the column `year_of_passing` on the `sp_form` table. All the data in the column will be lost.
  - You are about to drop the `sp_exam` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE `sp_exam` DROP FOREIGN KEY `sp_exam_sp_form_id_fkey`;

-- AlterTable
ALTER TABLE `sp_form` DROP COLUMN `birth_place`,
    DROP COLUMN `board`,
    DROP COLUMN `caste_category`,
    DROP COLUMN `comm_city`,
    DROP COLUMN `comm_contact_no`,
    DROP COLUMN `comm_district`,
    DROP COLUMN `comm_email`,
    DROP COLUMN `comm_house_no`,
    DROP COLUMN `comm_mobile`,
    DROP COLUMN `comm_pincode`,
    DROP COLUMN `comm_state`,
    DROP COLUMN `comm_street`,
    DROP COLUMN `dob`,
    DROP COLUMN `education`,
    DROP COLUMN `first_name`,
    DROP COLUMN `gender`,
    DROP COLUMN `last_name`,
    DROP COLUMN `middle_name`,
    DROP COLUMN `month_of_passing`,
    DROP COLUMN `nationality`,
    DROP COLUMN `other_qualification`,
    DROP COLUMN `perm_city`,
    DROP COLUMN `perm_contact_no`,
    DROP COLUMN `perm_district`,
    DROP COLUMN `perm_email`,
    DROP COLUMN `perm_house_no`,
    DROP COLUMN `perm_mobile`,
    DROP COLUMN `perm_pincode`,
    DROP COLUMN `perm_state`,
    DROP COLUMN `perm_street`,
    DROP COLUMN `profession`,
    DROP COLUMN `roll_no`,
    DROP COLUMN `same_as_communication`,
    DROP COLUMN `title`,
    DROP COLUMN `year_of_passing`,
    ADD COLUMN `batch_id` VARCHAR(30) NULL,
    ADD COLUMN `batch_id_gen_date` DATE NULL,
    ADD COLUMN `batch_sso_id` INTEGER NULL,
    ADD COLUMN `date_received_from_spoc` DATE NULL,
    ADD COLUMN `date_shared_with_spoc` DATE NULL,
    ADD COLUMN `exam_appeared_date` DATE NULL,
    ADD COLUMN `exam_appr_date` DATE NULL,
    ADD COLUMN `exam_appr_sso` INTEGER NULL,
    ADD COLUMN `exam_appr_status` VARCHAR(10) NULL,
    ADD COLUMN `exam_date_1` DATE NULL,
    ADD COLUMN `exam_date_2` DATE NULL,
    ADD COLUMN `exam_date_3` DATE NULL,
    ADD COLUMN `exam_end_date` DATE NULL,
    ADD COLUMN `exam_enrollment_no` VARCHAR(30) NULL,
    ADD COLUMN `exam_marks` INTEGER NULL,
    ADD COLUMN `exam_rej_date` DATE NULL,
    ADD COLUMN `exam_rej_reason` VARCHAR(30) NULL,
    ADD COLUMN `exam_rej_sso` INTEGER NULL,
    ADD COLUMN `exam_result` VARCHAR(30) NULL,
    ADD COLUMN `exam_result_date` DATE NULL,
    ADD COLUMN `exam_status` VARCHAR(60) NULL,
    ADD COLUMN `examination_batch_no` VARCHAR(30) NULL,
    ADD COLUMN `payment_mode` VARCHAR(10) NULL,
    ADD COLUMN `pre_select_location_id` INTEGER UNSIGNED NULL,
    ADD COLUMN `preferred_language_id` INTEGER UNSIGNED NULL,
    ADD COLUMN `preferred_location_id` INTEGER UNSIGNED NULL,
    ADD COLUMN `req_received_date` DATE NULL,
    ADD COLUMN `req_user_id` INTEGER NULL,
    ADD COLUMN `req_user_type` VARCHAR(10) NULL,
    ADD COLUMN `sbig_branch_id` INTEGER UNSIGNED NULL,
    ADD COLUMN `score_card_reg_no` VARCHAR(30) NULL,
    ADD COLUMN `sp_appr_date` DATE NULL,
    ADD COLUMN `sp_appr_sso` INTEGER NULL,
    ADD COLUMN `sp_edit_sso` INTEGER NULL,
    ADD COLUMN `sp_language_id` INTEGER UNSIGNED NULL,
    ADD COLUMN `sp_remarks` VARCHAR(220) NULL,
    ADD COLUMN `urn` VARCHAR(30) NULL;

-- DropTable
DROP TABLE `sp_exam`;
