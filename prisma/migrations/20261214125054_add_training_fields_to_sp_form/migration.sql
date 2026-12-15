-- AlterTable
ALTER TABLE `sp_form` ADD COLUMN `training_complete` BOOLEAN NULL,
    ADD COLUMN `training_end_date` DATE NULL,
    ADD COLUMN `training_hrs_completed` TINYINT UNSIGNED NULL,
    ADD COLUMN `training_hrs_selected` TINYINT UNSIGNED NULL,
    ADD COLUMN `training_payment` BOOLEAN NULL,
    ADD COLUMN `training_start_date` DATE NULL,
    ADD COLUMN `training_status` VARCHAR(30) NULL;
