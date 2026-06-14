-- AlterTable
ALTER TABLE `certificate_templates` MODIFY `description` TEXT NULL;

-- AlterTable
ALTER TABLE `events` MODIFY `description` TEXT NOT NULL;

-- AlterTable
ALTER TABLE `notifications` MODIFY `message` TEXT NOT NULL;

-- AlterTable
ALTER TABLE `settings` MODIFY `setting_value` TEXT NOT NULL;

-- AlterTable
ALTER TABLE `users` MODIFY `refresh_token` TEXT NULL,
    MODIFY `reset_token` TEXT NULL,
    MODIFY `verify_token` TEXT NULL;
