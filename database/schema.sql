-- Lead Management System - Minimal MySQL Schema & Seed Data

CREATE DATABASE IF NOT EXISTS `lead_management_system`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `lead_management_system`;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS `lead_updates`;
DROP TABLE IF EXISTS `leads`;
DROP TABLE IF EXISTS `lead_statuses`;
DROP TABLE IF EXISTS `users`;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. Users table
CREATE TABLE `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `role` ENUM('admin', 'user') NOT NULL DEFAULT 'user',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Lead Statuses table
CREATE TABLE `lead_statuses` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(60) NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_lead_statuses_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Leads table (phone stored as VARCHAR; unique country_code + phone)
CREATE TABLE `leads` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(120) NOT NULL,
  `country_code` VARCHAR(10) NOT NULL,
  `phone` VARCHAR(20) NOT NULL,
  `status_id` INT UNSIGNED NOT NULL,
  `created_by` INT UNSIGNED NOT NULL,
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_leads_country_phone` (`country_code`, `phone`),
  KEY `idx_leads_status_id` (`status_id`),
  KEY `idx_leads_created_by` (`created_by`),
  CONSTRAINT `fk_leads_status` FOREIGN KEY (`status_id`) REFERENCES `lead_statuses` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT `fk_leads_user` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Lead Updates table (append-only follow-up history)
CREATE TABLE `lead_updates` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `lead_id` INT UNSIGNED NOT NULL,
  `status_id` INT UNSIGNED NOT NULL,
  `message` TEXT NOT NULL,
  `next_interaction_date` DATE NULL DEFAULT NULL,
  `created_by` INT UNSIGNED NOT NULL,
  `created_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_lead_updates_lead_id` (`lead_id`),
  KEY `idx_lead_updates_next_date` (`next_interaction_date`),
  CONSTRAINT `fk_lead_updates_lead` FOREIGN KEY (`lead_id`) REFERENCES `leads` (`id`) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT `fk_lead_updates_status` FOREIGN KEY (`status_id`) REFERENCES `lead_statuses` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT `fk_lead_updates_user` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed Users (password for both accounts: "password")
INSERT INTO `users` (`id`, `name`, `email`, `password`, `role`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 'Admin User', 'admin@example.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', 1, NOW(), NOW()),
(2, 'Sales User', 'user@example.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'user', 1, NOW(), NOW());

-- Seed Lead Statuses
INSERT INTO `lead_statuses` (`id`, `name`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 'New', 1, NOW(), NOW()),
(2, 'Contacted', 1, NOW(), NOW()),
(3, 'Interested', 1, NOW(), NOW()),
(4, 'Follow-up', 1, NOW(), NOW()),
(5, 'Converted', 1, NOW(), NOW()),
(6, 'Not Interested', 1, NOW(), NOW());

-- Sample Leads (spanning Admin & User ownership for testing RBAC)
INSERT INTO `leads` (`id`, `name`, `country_code`, `phone`, `status_id`, `created_by`, `created_at`, `updated_at`) VALUES
(1, 'Aarav Sharma', '+91', '9876543210', 4, 2, NOW(), NOW()),
(2, 'Priya Nair', '+91', '9822334455', 3, 2, NOW(), NOW()),
(3, 'Rahul Verma', '+91', '9811223344', 1, 1, NOW(), NOW()),
(4, 'Sophia Miller', '+1', '4155550199', 2, 1, NOW(), NOW()),
(5, 'Vikram Patel', '+91', '9765432109', 5, 2, NOW(), NOW());

-- Sample Follow-up Updates
INSERT INTO `lead_updates` (`lead_id`, `status_id`, `message`, `next_interaction_date`, `created_by`, `created_at`) VALUES
(1, 2, 'Initial discovery call completed.', NULL, 2, DATE_SUB(NOW(), INTERVAL 2 DAY)),
(1, 4, 'Requested product demo and pricing sheet.', DATE_ADD(CURDATE(), INTERVAL 1 DAY), 2, DATE_SUB(NOW(), INTERVAL 1 DAY)),
(2, 3, 'Interested in annual plan; follow up after team review.', DATE_ADD(CURDATE(), INTERVAL 3 DAY), 2, NOW()),
(4, 2, 'Sent introductory email and product deck.', DATE_ADD(CURDATE(), INTERVAL 2 DAY), 1, NOW());
