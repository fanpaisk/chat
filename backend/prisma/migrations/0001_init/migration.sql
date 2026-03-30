-- CreateTable
CREATE TABLE `users` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `username` VARCHAR(64) NOT NULL,
    `password_hash` VARCHAR(255) NOT NULL,
    `role` VARCHAR(32) NOT NULL DEFAULT 'USER',
    `account_status` VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    `nickname` VARCHAR(64) NULL,
    `avatar_url` VARCHAR(512) NULL,
    `member_expire_at` DATETIME(3) NULL,
    `last_login_at` DATETIME(3) NULL,
    `last_login_ip` VARCHAR(64) NULL,
    `register_ip` VARCHAR(64) NULL,
    `remark` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `uk_username`(`username`),
    INDEX `idx_role`(`role`),
    INDEX `idx_member_expire_at`(`member_expire_at`),
    INDEX `idx_account_status`(`account_status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `user_login_logs` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT UNSIGNED NULL,
    `username` VARCHAR(64) NOT NULL,
    `ip` VARCHAR(64) NULL,
    `user_agent` VARCHAR(512) NULL,
    `login_result` VARCHAR(32) NOT NULL,
    `fail_reason` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `idx_user_id`(`user_id`),
    INDEX `idx_username`(`username`),
    INDEX `idx_created_at`(`created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `user_refresh_tokens` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT UNSIGNED NOT NULL,
    `token_hash` VARCHAR(255) NOT NULL,
    `device_type` VARCHAR(64) NULL,
    `device_name` VARCHAR(128) NULL,
    `ip` VARCHAR(64) NULL,
    `expires_at` DATETIME(3) NOT NULL,
    `revoked_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `uk_token_hash`(`token_hash`),
    INDEX `idx_user_id`(`user_id`),
    INDEX `idx_expires_at`(`expires_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `membership_plans` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `plan_name` VARCHAR(64) NOT NULL,
    `amount_cent` INTEGER UNSIGNED NOT NULL,
    `duration_days` INTEGER UNSIGNED NOT NULL,
    `description` VARCHAR(255) NULL,
    `status` VARCHAR(32) NOT NULL DEFAULT 'ENABLED',
    `sort_order` INTEGER NOT NULL DEFAULT 0,
    `is_deleted` BOOLEAN NOT NULL DEFAULT false,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `idx_status_sort`(`status`, `sort_order`),
    INDEX `idx_is_deleted`(`is_deleted`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `user_membership_records` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT UNSIGNED NOT NULL,
    `change_type` VARCHAR(32) NOT NULL,
    `source_order_id` BIGINT UNSIGNED NULL,
    `plan_id` BIGINT UNSIGNED NULL,
    `before_expire_at` DATETIME(3) NULL,
    `after_expire_at` DATETIME(3) NULL,
    `change_days` INTEGER NOT NULL DEFAULT 0,
    `operator_user_id` BIGINT UNSIGNED NULL,
    `remark` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `idx_user_id_created_at`(`user_id`, `created_at`),
    INDEX `idx_source_order_id`(`source_order_id`),
    INDEX `idx_plan_id`(`plan_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payment_configs` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `gateway_code` VARCHAR(64) NOT NULL,
    `gateway_name` VARCHAR(128) NOT NULL,
    `merchant_id` VARCHAR(128) NULL,
    `app_id` VARCHAR(128) NULL,
    `api_key_encrypted` TEXT NULL,
    `api_secret_encrypted` TEXT NULL,
    `notify_url` VARCHAR(512) NULL,
    `return_url` VARCHAR(512) NULL,
    `extra_config_json` JSON NULL,
    `status` VARCHAR(32) NOT NULL DEFAULT 'ENABLED',
    `is_default` BOOLEAN NOT NULL DEFAULT false,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `uk_gateway_code`(`gateway_code`),
    INDEX `idx_status_default`(`status`, `is_default`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payment_orders` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `order_no` VARCHAR(64) NOT NULL,
    `user_id` BIGINT UNSIGNED NOT NULL,
    `plan_id` BIGINT UNSIGNED NOT NULL,
    `payment_config_id` BIGINT UNSIGNED NULL,
    `amount_cent` INTEGER UNSIGNED NOT NULL,
    `currency` VARCHAR(16) NOT NULL DEFAULT 'CNY',
    `status` VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    `payment_channel` VARCHAR(64) NULL,
    `third_party_order_no` VARCHAR(128) NULL,
    `subject` VARCHAR(128) NULL,
    `body` VARCHAR(255) NULL,
    `paid_at` DATETIME(3) NULL,
    `closed_at` DATETIME(3) NULL,
    `expire_at` DATETIME(3) NULL,
    `client_ip` VARCHAR(64) NULL,
    `client_user_agent` VARCHAR(512) NULL,
    `extra_data_json` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `uk_order_no`(`order_no`),
    INDEX `idx_user_id_created_at`(`user_id`, `created_at`),
    INDEX `idx_plan_id`(`plan_id`),
    INDEX `idx_status_created_at`(`status`, `created_at`),
    INDEX `idx_third_party_order_no`(`third_party_order_no`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payment_callbacks` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `order_id` BIGINT UNSIGNED NULL,
    `order_no` VARCHAR(64) NULL,
    `third_party_order_no` VARCHAR(128) NULL,
    `gateway_code` VARCHAR(64) NULL,
    `callback_status` VARCHAR(32) NOT NULL DEFAULT 'RECEIVED',
    `verify_result` VARCHAR(32) NULL,
    `request_headers_json` JSON NULL,
    `request_body_raw` LONGTEXT NULL,
    `response_body_raw` LONGTEXT NULL,
    `error_message` VARCHAR(512) NULL,
    `received_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `processed_at` DATETIME(3) NULL,

    INDEX `idx_order_id`(`order_id`),
    INDEX `idx_order_no`(`order_no`),
    INDEX `idx_third_party_order_no`(`third_party_order_no`),
    INDEX `idx_received_at`(`received_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ai_models` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `model_name` VARCHAR(128) NOT NULL,
    `provider_name` VARCHAR(128) NOT NULL,
    `provider_code` VARCHAR(64) NOT NULL,
    `base_url` VARCHAR(512) NOT NULL,
    `api_key_encrypted` TEXT NULL,
    `model_code` VARCHAR(128) NOT NULL,
    `temperature` DECIMAL(3, 2) NULL,
    `max_output_tokens` INTEGER UNSIGNED NULL,
    `timeout_ms` INTEGER UNSIGNED NOT NULL DEFAULT 60000,
    `status` VARCHAR(32) NOT NULL DEFAULT 'ENABLED',
    `sort_order` INTEGER NOT NULL DEFAULT 0,
    `is_default` BOOLEAN NOT NULL DEFAULT false,
    `extra_config_json` JSON NULL,
    `created_by` BIGINT UNSIGNED NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `idx_status_sort`(`status`, `sort_order`),
    INDEX `idx_is_default`(`is_default`),
    INDEX `idx_provider_code`(`provider_code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `conversations` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT UNSIGNED NOT NULL,
    `title` VARCHAR(255) NOT NULL,
    `model_id` BIGINT UNSIGNED NULL,
    `status` VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    `message_count` INTEGER UNSIGNED NOT NULL DEFAULT 0,
    `last_message_at` DATETIME(3) NULL,
    `pinned_at` DATETIME(3) NULL,
    `deleted_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `idx_user_id_last_message_at`(`user_id`, `last_message_at`),
    INDEX `idx_user_id_status`(`user_id`, `status`),
    INDEX `idx_model_id`(`model_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `conversation_messages` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `conversation_id` BIGINT UNSIGNED NOT NULL,
    `user_id` BIGINT UNSIGNED NOT NULL,
    `model_id` BIGINT UNSIGNED NULL,
    `role` VARCHAR(16) NOT NULL,
    `content` LONGTEXT NOT NULL,
    `seq` INTEGER UNSIGNED NOT NULL,
    `round_no` INTEGER UNSIGNED NULL,
    `input_tokens` INTEGER UNSIGNED NULL,
    `output_tokens` INTEGER UNSIGNED NULL,
    `finish_reason` VARCHAR(64) NULL,
    `request_id` VARCHAR(128) NULL,
    `error_code` VARCHAR(64) NULL,
    `error_message` VARCHAR(512) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `idx_conversation_id_created_at`(`conversation_id`, `created_at`),
    INDEX `idx_user_id_created_at`(`user_id`, `created_at`),
    INDEX `idx_round_no`(`conversation_id`, `round_no`),
    UNIQUE INDEX `uk_conversation_seq`(`conversation_id`, `seq`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ai_call_logs` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT UNSIGNED NOT NULL,
    `conversation_id` BIGINT UNSIGNED NULL,
    `message_id` BIGINT UNSIGNED NULL,
    `model_id` BIGINT UNSIGNED NULL,
    `provider_code` VARCHAR(64) NULL,
    `request_payload_json` JSON NULL,
    `response_payload_json` JSON NULL,
    `http_status` INTEGER NULL,
    `success_flag` BOOLEAN NOT NULL DEFAULT false,
    `latency_ms` INTEGER UNSIGNED NULL,
    `error_code` VARCHAR(64) NULL,
    `error_message` VARCHAR(512) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `idx_user_id_created_at`(`user_id`, `created_at`),
    INDEX `idx_model_id_created_at`(`model_id`, `created_at`),
    INDEX `idx_success_flag_created_at`(`success_flag`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `admin_operation_logs` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `admin_user_id` BIGINT UNSIGNED NOT NULL,
    `module` VARCHAR(64) NOT NULL,
    `action` VARCHAR(64) NOT NULL,
    `target_type` VARCHAR(64) NULL,
    `target_id` VARCHAR(64) NULL,
    `request_method` VARCHAR(16) NULL,
    `request_path` VARCHAR(255) NULL,
    `request_ip` VARCHAR(64) NULL,
    `operation_detail_json` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `idx_admin_user_id_created_at`(`admin_user_id`, `created_at`),
    INDEX `idx_module_created_at`(`module`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `system_configs` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `config_key` VARCHAR(128) NOT NULL,
    `config_value` LONGTEXT NULL,
    `value_type` VARCHAR(32) NOT NULL DEFAULT 'STRING',
    `description` VARCHAR(255) NULL,
    `updated_by` BIGINT UNSIGNED NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `uk_config_key`(`config_key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `user_login_logs` ADD CONSTRAINT `user_login_logs_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_refresh_tokens` ADD CONSTRAINT `user_refresh_tokens_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `membership_plans` ADD CONSTRAINT `membership_plans_created_by_fkey` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `membership_plans` ADD CONSTRAINT `membership_plans_updated_by_fkey` FOREIGN KEY (`updated_by`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_membership_records` ADD CONSTRAINT `user_membership_records_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_membership_records` ADD CONSTRAINT `user_membership_records_operator_user_id_fkey` FOREIGN KEY (`operator_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_membership_records` ADD CONSTRAINT `user_membership_records_source_order_id_fkey` FOREIGN KEY (`source_order_id`) REFERENCES `payment_orders`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_membership_records` ADD CONSTRAINT `user_membership_records_plan_id_fkey` FOREIGN KEY (`plan_id`) REFERENCES `membership_plans`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payment_configs` ADD CONSTRAINT `payment_configs_created_by_fkey` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payment_configs` ADD CONSTRAINT `payment_configs_updated_by_fkey` FOREIGN KEY (`updated_by`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payment_orders` ADD CONSTRAINT `payment_orders_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payment_orders` ADD CONSTRAINT `payment_orders_plan_id_fkey` FOREIGN KEY (`plan_id`) REFERENCES `membership_plans`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payment_orders` ADD CONSTRAINT `payment_orders_payment_config_id_fkey` FOREIGN KEY (`payment_config_id`) REFERENCES `payment_configs`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payment_callbacks` ADD CONSTRAINT `payment_callbacks_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `payment_orders`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ai_models` ADD CONSTRAINT `ai_models_created_by_fkey` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ai_models` ADD CONSTRAINT `ai_models_updated_by_fkey` FOREIGN KEY (`updated_by`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `conversations` ADD CONSTRAINT `conversations_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `conversations` ADD CONSTRAINT `conversations_model_id_fkey` FOREIGN KEY (`model_id`) REFERENCES `ai_models`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `conversation_messages` ADD CONSTRAINT `conversation_messages_conversation_id_fkey` FOREIGN KEY (`conversation_id`) REFERENCES `conversations`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `conversation_messages` ADD CONSTRAINT `conversation_messages_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `conversation_messages` ADD CONSTRAINT `conversation_messages_model_id_fkey` FOREIGN KEY (`model_id`) REFERENCES `ai_models`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ai_call_logs` ADD CONSTRAINT `ai_call_logs_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ai_call_logs` ADD CONSTRAINT `ai_call_logs_conversation_id_fkey` FOREIGN KEY (`conversation_id`) REFERENCES `conversations`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ai_call_logs` ADD CONSTRAINT `ai_call_logs_message_id_fkey` FOREIGN KEY (`message_id`) REFERENCES `conversation_messages`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ai_call_logs` ADD CONSTRAINT `ai_call_logs_model_id_fkey` FOREIGN KEY (`model_id`) REFERENCES `ai_models`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `admin_operation_logs` ADD CONSTRAINT `admin_operation_logs_admin_user_id_fkey` FOREIGN KEY (`admin_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `system_configs` ADD CONSTRAINT `system_configs_updated_by_fkey` FOREIGN KEY (`updated_by`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

