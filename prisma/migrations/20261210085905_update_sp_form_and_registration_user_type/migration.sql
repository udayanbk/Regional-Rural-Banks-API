
-- Step 1: Temporarily allow both old and new enum values
ALTER TABLE `rrb_registrations`
MODIFY COLUMN `user_type` ENUM(
    'SP_EMPLOYEE',
    'LICENSING_USER',
    'SALES_SUPPORT_OFFICER',
    'SALES_OPERATIONS_EXECUTIVE',
    'REGIONAL_MANAGER'
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL;

-- Step 2: Convert existing records to the new enum value
UPDATE `rrb_registrations`
SET `user_type` = 'SALES_OPERATIONS_EXECUTIVE'
WHERE `user_type` = 'SALES_SUPPORT_OFFICER';

-- Step 3: Remove the old enum value
ALTER TABLE `rrb_registrations`
MODIFY COLUMN `user_type` ENUM(
    'SP_EMPLOYEE',
    'LICENSING_USER',
    'SALES_OPERATIONS_EXECUTIVE',
    'REGIONAL_MANAGER'
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL;

-- Step 4: Add the two new columns
ALTER TABLE `sp_form`
ADD COLUMN `rm_update_date` DATETIME(0) NULL,
ADD COLUMN `sp_update_date` DATETIME(0) NULL;
