-- Rename sp_id to sp_user_id and add new columns
ALTER TABLE `milestone_logs`
    CHANGE COLUMN `sp_id` `sp_user_id` INTEGER NULL,
    ADD COLUMN `employee_id` VARCHAR(30) NULL,
    ADD COLUMN `sp_form_id` INTEGER UNSIGNED NULL;

-- CreateIndex
CREATE INDEX `idx_milestone_sp_employee`
ON `milestone_logs`(`sp_user_id`, `employee_id`);

-- AddForeignKey
ALTER TABLE `milestone_logs`
ADD CONSTRAINT `milestone_logs_sp_form_id_fkey`
FOREIGN KEY (`sp_form_id`)
REFERENCES `sp_form`(`id`)
ON DELETE SET NULL
ON UPDATE CASCADE;