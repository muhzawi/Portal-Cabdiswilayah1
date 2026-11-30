-- MySQL dump 10.13  Distrib 8.0.44, for Win64 (x86_64)
--
-- Host: localhost    Database: db_disdikbaru
-- ------------------------------------------------------
-- Server version	8.0.44

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `activity_logs`
--

DROP TABLE IF EXISTS `activity_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `activity_logs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `actor_id` varchar(191) DEFAULT NULL,
  `action` varchar(80) NOT NULL,
  `target_id` varchar(191) DEFAULT NULL,
  `details` json DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_activity_actor` (`actor_id`),
  KEY `idx_activity_target` (`target_id`),
  KEY `idx_activity_created_id` (`created_at`,`id`),
  CONSTRAINT `fk_activity_actor` FOREIGN KEY (`actor_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_activity_target` FOREIGN KEY (`target_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=78 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `activity_logs`
--

LOCK TABLES `activity_logs` WRITE;
/*!40000 ALTER TABLE `activity_logs` DISABLE KEYS */;
INSERT INTO `activity_logs` VALUES (1,'usr-1790242403755','user_rejected','usr-1790252152360',NULL,'2026-09-24 12:43:12'),(2,'usr-1790242403755','application_created',NULL,'{\"appId\": \"akademink\", \"appName\": \"akademink\"}','2026-09-24 13:01:51'),(3,'usr-1790242403755','login',NULL,NULL,'2026-10-09 11:35:30'),(4,'usr-1790242403755','login',NULL,NULL,'2026-11-15 08:32:56'),(5,'usr-1790242403755','school_created',NULL,'{\"name\": \"sd_sukasuka\"}','2026-11-15 08:33:45'),(6,'usr-1790242403755','login',NULL,NULL,'2026-11-15 08:40:04'),(7,'usr-1790242403755','school_updated',NULL,'{\"name\": \"sd_sukasuka\", \"status\": \"approved\"}','2026-11-15 08:40:18'),(8,'usr-1790242403755','school_app_access_changed',NULL,'{\"applicationIds\": [\"akademink\"]}','2026-11-15 08:40:18'),(9,'usr-1790242403755','school_deleted',NULL,'{\"npsn\": \"12345678\"}','2026-11-15 08:40:29'),(10,'usr-1790242403755','school_created',NULL,'{\"name\": \"sd_prabowoKOnt\", \"npsn\": \"12345678\"}','2026-11-15 08:41:19'),(11,'usr-1790242403755','login',NULL,NULL,'2026-11-20 08:56:45'),(13,'usr-1790242403755','login',NULL,NULL,'2026-11-20 08:59:50'),(14,'usr-1790242403755','school_updated',NULL,'{\"name\": \"sd_prabowoKOnt\", \"status\": \"approved\"}','2026-11-20 09:00:27'),(15,'usr-1790242403755','school_app_access_changed',NULL,'{\"applicationIds\": [\"akademink\"]}','2026-11-20 09:00:27'),(17,'usr-1790242403755','login',NULL,NULL,'2026-11-20 09:02:37'),(18,'usr-1790242403755','login',NULL,NULL,'2026-11-20 09:12:29'),(19,'usr-1790242403755','login',NULL,NULL,'2026-11-20 09:35:22'),(20,'usr-1790242403755','school_password_setup_link_sent',NULL,'{\"npsn\": \"12345678\"}','2026-11-20 09:36:40'),(21,'usr-1790242403755','login',NULL,NULL,'2026-11-20 09:47:43'),(22,'usr-1790242403755','school_temporary_password_sent',NULL,'{\"npsn\": \"12345678\"}','2026-11-20 09:48:02'),(24,'usr-1790242403755','login',NULL,NULL,'2026-11-20 09:52:01'),(25,'usr-1790242403755','school_updated',NULL,'{\"name\": \"sd_prabowoKOnt\", \"status\": \"approved\"}','2026-11-20 09:57:26'),(26,'usr-1790242403755','school_app_access_changed',NULL,'{\"applicationIds\": [\"akademink\"]}','2026-11-20 09:57:26'),(27,'usr-1790242403755','login',NULL,NULL,'2026-11-20 10:12:09'),(28,'usr-1790242403755','login',NULL,NULL,'2026-11-20 10:40:23'),(29,'usr-1790242403755','school_created',NULL,'{\"name\": \"testinguntuksekolah\", \"npsn\": \"12233445\"}','2026-11-20 10:40:35'),(30,'usr-1790242403755','login',NULL,NULL,'2026-11-23 07:06:10'),(31,'usr-1790242403755','login',NULL,NULL,'2026-11-29 09:45:59'),(32,'usr-1790242403755','admin_department_created',NULL,'{\"name\": \"ujang\"}','2026-11-29 09:47:49'),(33,'usr-1790242403755','role_changed','usr-1790252152360','{\"role\": \"admin\"}','2026-11-29 09:47:59'),(34,'usr-1790242403755','app_access_changed','usr-1790252152360','{\"applicationIds\": []}','2026-11-29 09:47:59'),(35,'usr-1790242403755','admin_department_updated','usr-1790252152360','{\"department\": \"ujang\"}','2026-11-29 09:47:59'),(36,'usr-1790242403755','admin_created',NULL,'{\"department\": \"Bidang SMA\"}','2026-11-29 09:50:29'),(37,NULL,'login',NULL,NULL,'2026-11-29 09:53:39'),(38,NULL,'password_changed',NULL,'{\"initialAdminPasswordChange\": true}','2026-11-29 09:53:52'),(39,'usr-1790242403755','login',NULL,NULL,'2026-11-29 09:55:17'),(40,'usr-1790242403755','application_created',NULL,'{\"appId\": \"testing\", \"appName\": \"Testing\"}','2026-11-29 09:56:40'),(42,NULL,'login',NULL,NULL,'2026-11-29 09:58:28'),(43,NULL,'application_status_changed',NULL,'{\"appId\": \"akademink\", \"status\": \"offline\"}','2026-11-29 09:59:43'),(44,NULL,'application_status_changed',NULL,'{\"appId\": \"akademink\", \"status\": \"available\"}','2026-11-29 09:59:48'),(45,'usr-1790242403755','login',NULL,NULL,'2026-11-29 10:00:48'),(46,'usr-1790242403755','school_updated',NULL,'{\"name\": \"sd_prabowoKOnt\", \"status\": \"approved\"}','2026-11-29 10:01:12'),(47,'usr-1790242403755','school_app_access_changed',NULL,'{\"applicationIds\": [\"akademink\", \"testing\"]}','2026-11-29 10:01:12'),(48,'usr-1790242403755','school_updated',NULL,'{\"name\": \"testinguntuksekolah\", \"status\": \"approved\"}','2026-11-29 10:01:18'),(49,'usr-1790242403755','school_app_access_changed',NULL,'{\"applicationIds\": [\"akademink\", \"testing\"]}','2026-11-29 10:01:18'),(50,'usr-1790242403755','login',NULL,NULL,'2026-11-29 10:17:36'),(51,'usr-1790242403755','school_deleted',NULL,'{\"npsn\": \"12233445\"}','2026-11-29 10:20:52'),(52,'usr-1790242403755','school_created',NULL,'{\"name\": \"testing_bosku\", \"npsn\": \"12233445\"}','2026-11-29 10:21:49'),(53,'usr-1790242403755','school_created',NULL,'{\"name\": \"tes_dua\", \"npsn\": \"11111111\"}','2026-11-29 10:21:53'),(54,'usr-1790242403755','login',NULL,NULL,'2026-11-29 11:22:51'),(57,'usr-1790242403755','login',NULL,NULL,'2026-11-30 10:36:20'),(59,'usr-1790242403755','school_deleted',NULL,'{\"npsn\": \"12345678\"}','2026-11-30 10:37:46'),(60,'usr-1790242403755','login',NULL,NULL,'2026-11-30 10:40:32'),(61,'usr-1790242403755','login',NULL,NULL,'2026-11-30 10:43:27'),(62,'usr-1790242403755','admin_created',NULL,'{\"department\": \"Tata Usaha\"}','2026-11-30 10:44:13'),(64,'usr-1790242403755','admin_created','cb734e8d-2d89-4d7a-b3e3-664972e249e4','{\"department\": \"Bidang SMA\"}','2026-11-30 10:52:12'),(65,'cb734e8d-2d89-4d7a-b3e3-664972e249e4','login',NULL,NULL,'2026-11-30 10:54:10'),(66,'cb734e8d-2d89-4d7a-b3e3-664972e249e4','password_changed',NULL,'{\"initialAdminPasswordChange\": true}','2026-11-30 10:54:30'),(67,'cb734e8d-2d89-4d7a-b3e3-664972e249e4','login',NULL,NULL,'2026-11-30 10:56:32'),(68,'usr-1790242403755','login',NULL,NULL,'2026-11-30 10:58:31'),(69,'usr-1790242403755','admin_department_deleted',NULL,'{\"name\": \"ujang\", \"affectedAdmins\": 1}','2026-11-30 10:59:29'),(70,'usr-1790242403755','admin_department_created',NULL,'{\"name\": \"kont\"}','2026-11-30 10:59:54'),(71,'usr-1790242403755','admin_department_deleted',NULL,'{\"name\": \"kont\", \"affectedAdmins\": 0}','2026-11-30 11:00:05'),(72,'usr-1790242403755','school_created',NULL,'{\"name\": \"sma aja\", \"npsn\": \"12345678\"}','2026-11-30 11:12:27'),(74,'usr-1790242403755','login',NULL,NULL,'2026-11-30 11:20:36');
/*!40000 ALTER TABLE `activity_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `admin_departments`
--

DROP TABLE IF EXISTS `admin_departments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `admin_departments` (
  `name` varchar(255) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admin_departments`
--

LOCK TABLES `admin_departments` WRITE;
/*!40000 ALTER TABLE `admin_departments` DISABLE KEYS */;
INSERT INTO `admin_departments` VALUES ('Bidang SMA','2026-11-29 09:42:44'),('Bidang SMK','2026-11-29 09:42:44'),('Tata Usaha','2026-11-29 09:42:44');
/*!40000 ALTER TABLE `admin_departments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `applications`
--

DROP TABLE IF EXISTS `applications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `applications` (
  `id` varchar(255) NOT NULL,
  `name` varchar(255) NOT NULL,
  `category` varchar(255) NOT NULL,
  `description` text NOT NULL,
  `status` enum('available','maintenance','offline') NOT NULL DEFAULT 'available',
  `version` varchar(50) NOT NULL DEFAULT '1.0.0',
  `url` varchar(500) NOT NULL,
  `icon_url` mediumtext,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_applications_name` (`name`),
  CONSTRAINT `chk_applications_url` CHECK (regexp_like(`url`,_utf8mb4'^https?://'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `applications`
--

LOCK TABLES `applications` WRITE;
/*!40000 ALTER TABLE `applications` DISABLE KEYS */;
INSERT INTO `applications` VALUES ('akademink','akademink','Administrasi','ini akan mengarah ke google','available','1.0','https://github.com/muhzawi/Portal-Disdikwilayah1/tree/refactor1/backend',NULL,'2026-09-24 13:01:51','2026-11-29 09:59:48'),('testing','Testing','testing 1','testing1','available','1.0.0','https://github.com/guhhhhmedd?tab=overview&from=2026-11-01&to=2026-11-23',NULL,'2026-11-29 09:56:40','2026-11-29 09:56:40');
/*!40000 ALTER TABLE `applications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `auth_sessions`
--

DROP TABLE IF EXISTS `auth_sessions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `auth_sessions` (
  `id` char(36) NOT NULL,
  `subject_type` enum('user','school') NOT NULL,
  `subject_id` varchar(36) NOT NULL,
  `last_activity_at` datetime(6) NOT NULL,
  `expires_at` datetime NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_auth_sessions_subject` (`subject_type`,`subject_id`),
  KEY `idx_auth_sessions_expires` (`expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `auth_sessions`
--

LOCK TABLES `auth_sessions` WRITE;
/*!40000 ALTER TABLE `auth_sessions` DISABLE KEYS */;
INSERT INTO `auth_sessions` VALUES ('63c6cd05-6647-4108-83cf-e5947105dfae','user','usr-1790242403755','2026-11-29 17:01:18.698949','2026-11-30 17:00:48','2026-11-29 10:00:48'),('75cf19a4-8347-42b2-aa00-b9445cedd834','user','usr-1790242403755','2026-11-20 17:21:50.090448','2026-11-21 17:12:09','2026-11-20 10:12:09'),('810b6de2-0978-463f-ad13-3cf9916d3b07','user','usr-1790242403755','2026-11-30 18:36:10.998848','2026-12-01 18:20:36','2026-11-30 11:20:36'),('934a523b-f411-49b6-8f39-d12f945e3923','user','usr-1790242403755','2026-11-20 17:40:40.328433','2026-11-21 17:40:23','2026-11-20 10:40:23'),('ae44f71c-770a-4152-b147-651c5e6a6183','user','usr-1790242403755','2026-11-23 14:07:38.422574','2026-11-24 14:06:10','2026-11-23 07:06:10'),('d1374581-6761-4e29-84fe-7a607112f75e','user','usr-1790242403755','2026-11-20 16:18:44.324633','2026-11-21 16:12:29','2026-11-20 09:12:29'),('fe3f5324-a74d-43f7-afaf-979caeac740a','user','usr-1790242403755','2026-11-29 18:24:29.807053','2026-11-30 18:22:51','2026-11-29 11:22:51');
/*!40000 ALTER TABLE `auth_sessions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `login_ip_attempts`
--

DROP TABLE IF EXISTS `login_ip_attempts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `login_ip_attempts` (
  `ip_address` varchar(45) NOT NULL,
  `failed_attempts` tinyint unsigned NOT NULL DEFAULT '0',
  `window_started_at` datetime NOT NULL,
  `blocked_until` datetime DEFAULT NULL,
  PRIMARY KEY (`ip_address`),
  KEY `idx_login_ip_attempts_window` (`window_started_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `login_ip_attempts`
--

LOCK TABLES `login_ip_attempts` WRITE;
/*!40000 ALTER TABLE `login_ip_attempts` DISABLE KEYS */;
INSERT INTO `login_ip_attempts` VALUES ('::1',0,'2026-11-30 18:20:36',NULL);
/*!40000 ALTER TABLE `login_ip_attempts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `password_reset_tokens`
--

DROP TABLE IF EXISTS `password_reset_tokens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `password_reset_tokens` (
  `token_hash` char(64) NOT NULL,
  `user_id` varchar(36) NOT NULL,
  `expires_at` datetime NOT NULL,
  `used_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`token_hash`),
  KEY `idx_password_reset_user_created` (`user_id`,`created_at`),
  CONSTRAINT `fk_password_reset_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `password_reset_tokens`
--

LOCK TABLES `password_reset_tokens` WRITE;
/*!40000 ALTER TABLE `password_reset_tokens` DISABLE KEYS */;
/*!40000 ALTER TABLE `password_reset_tokens` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `school_application_access`
--

DROP TABLE IF EXISTS `school_application_access`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `school_application_access` (
  `school_npsn` char(8) NOT NULL,
  `application_id` varchar(255) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`school_npsn`,`application_id`),
  KEY `idx_school_application_access_application` (`application_id`),
  CONSTRAINT `fk_school_application_application` FOREIGN KEY (`application_id`) REFERENCES `applications` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_school_application_school` FOREIGN KEY (`school_npsn`) REFERENCES `schools` (`npsn`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `school_application_access`
--

LOCK TABLES `school_application_access` WRITE;
/*!40000 ALTER TABLE `school_application_access` DISABLE KEYS */;
/*!40000 ALTER TABLE `school_application_access` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `school_email_verification_tokens`
--

DROP TABLE IF EXISTS `school_email_verification_tokens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `school_email_verification_tokens` (
  `token_hash` char(64) NOT NULL,
  `school_npsn` char(8) NOT NULL,
  `email` varchar(255) NOT NULL,
  `expires_at` datetime NOT NULL,
  `used_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`token_hash`),
  KEY `idx_school_verification_school_created` (`school_npsn`,`created_at`),
  CONSTRAINT `fk_school_verification_school` FOREIGN KEY (`school_npsn`) REFERENCES `schools` (`npsn`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `school_email_verification_tokens`
--

LOCK TABLES `school_email_verification_tokens` WRITE;
/*!40000 ALTER TABLE `school_email_verification_tokens` DISABLE KEYS */;
/*!40000 ALTER TABLE `school_email_verification_tokens` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `school_login_codes`
--

DROP TABLE IF EXISTS `school_login_codes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `school_login_codes` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `school_npsn` char(8) NOT NULL,
  `email` varchar(255) NOT NULL,
  `request_ip` varchar(45) NOT NULL,
  `code_hash` char(64) NOT NULL,
  `failed_attempts` tinyint unsigned NOT NULL DEFAULT '0',
  `expires_at` datetime NOT NULL,
  `used_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_school_login_codes_school_created` (`school_npsn`,`created_at`),
  KEY `idx_school_login_codes_ip_created` (`request_ip`,`created_at`),
  KEY `idx_school_login_codes_expiry` (`expires_at`),
  CONSTRAINT `fk_school_login_codes_school` FOREIGN KEY (`school_npsn`) REFERENCES `schools` (`npsn`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `school_login_codes`
--

LOCK TABLES `school_login_codes` WRITE;
/*!40000 ALTER TABLE `school_login_codes` DISABLE KEYS */;
INSERT INTO `school_login_codes` VALUES (6,'12345678','teguh.5233151037@mhs.unimed.ac.id','::1','23a8c5cba76be07b3e1c8859b9efd0c0d461b652923a8436eb1e3742dadf9c30',0,'2026-11-30 18:18:48','2026-11-30 18:14:36','2026-11-30 11:13:48');
/*!40000 ALTER TABLE `school_login_codes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `school_task_recipients`
--

DROP TABLE IF EXISTS `school_task_recipients`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `school_task_recipients` (
  `task_id` bigint unsigned NOT NULL,
  `school_npsn` char(8) NOT NULL,
  `status` enum('pending','completed') NOT NULL DEFAULT 'pending',
  `completed_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`task_id`,`school_npsn`),
  KEY `idx_school_task_recipient_school_status_created` (`school_npsn`,`status`,`created_at`,`task_id`),
  CONSTRAINT `fk_school_task_recipients_school` FOREIGN KEY (`school_npsn`) REFERENCES `schools` (`npsn`) ON DELETE CASCADE,
  CONSTRAINT `fk_school_task_recipients_task` FOREIGN KEY (`task_id`) REFERENCES `school_tasks` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `school_task_recipients`
--

LOCK TABLES `school_task_recipients` WRITE;
/*!40000 ALTER TABLE `school_task_recipients` DISABLE KEYS */;
INSERT INTO `school_task_recipients` VALUES (4,'11111111','pending',NULL,'2026-11-30 11:34:06'),(4,'12233445','pending',NULL,'2026-11-30 11:34:06'),(4,'12345678','pending',NULL,'2026-11-30 11:34:06');
/*!40000 ALTER TABLE `school_task_recipients` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `school_tasks`
--

DROP TABLE IF EXISTS `school_tasks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `school_tasks` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `created_by` varchar(36) DEFAULT NULL,
  `title` varchar(255) NOT NULL,
  `description` text,
  `application_id` varchar(255) DEFAULT NULL,
  `target_url` varchar(2048) NOT NULL,
  `attachment_name` varchar(255) DEFAULT NULL,
  `attachment_mime` varchar(127) DEFAULT NULL,
  `attachment_data` mediumblob,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_school_tasks_creator` (`created_by`),
  KEY `fk_school_tasks_application` (`application_id`),
  KEY `idx_school_tasks_created_id` (`created_at`,`id`),
  CONSTRAINT `fk_school_tasks_application` FOREIGN KEY (`application_id`) REFERENCES `applications` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_school_tasks_creator` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `school_tasks`
--

LOCK TABLES `school_tasks` WRITE;
/*!40000 ALTER TABLE `school_tasks` DISABLE KEYS */;
INSERT INTO `school_tasks` VALUES (1,'usr-1790242403755','hey antek antek asing','saya dapat informasi','akademink','https://github.com/muhzawi/Portal-Disdikwilayah1/tree/refactor1/backend',NULL,NULL,NULL,'2026-11-20 08:57:33'),(4,'usr-1790242403755','upload','upload tugas','akademink','https://github.com/muhzawi/Portal-Disdikwilayah1/tree/refactor1/backend',NULL,NULL,NULL,'2026-11-30 11:34:06');
/*!40000 ALTER TABLE `school_tasks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `schools`
--

DROP TABLE IF EXISTS `schools`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `schools` (
  `npsn` char(8) NOT NULL,
  `name` varchar(255) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `password_change_required` tinyint(1) NOT NULL DEFAULT '1',
  `status` enum('pending','approved','rejected') NOT NULL DEFAULT 'approved',
  `app_access_mode` enum('all','selected') NOT NULL DEFAULT 'all',
  `email` varchar(255) DEFAULT NULL,
  `phone` varchar(30) DEFAULT NULL,
  `pending_email` varchar(255) DEFAULT NULL,
  `email_verified_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`npsn`),
  UNIQUE KEY `schools_email_unique` (`email`),
  UNIQUE KEY `schools_pending_email_unique` (`pending_email`),
  KEY `idx_schools_created_npsn` (`created_at`,`npsn`),
  KEY `idx_schools_status_created_npsn` (`status`,`created_at`,`npsn`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `schools`
--

LOCK TABLES `schools` WRITE;
/*!40000 ALTER TABLE `schools` DISABLE KEYS */;
INSERT INTO `schools` VALUES ('11111111','tes_dua','$2a$10$7lbs.ZjAdMT9zK9GVezeM.i8AqmSWKddbHHUqiuX3p.aQpn2/1k6S',1,'approved','all','teguharif550@gmail.com','0123456544',NULL,NULL,'2026-11-29 10:21:53','2026-11-29 10:21:53'),('12233445','testing_bosku','$2a$10$spt1DqDXe/48XfPfcjbXBOi9J/sHnxOcvG9/eT1g9AvtbWxKF5Zn.',1,'approved','all','teguharif5505@gmail.com','0812345678',NULL,NULL,'2026-11-29 10:21:48','2026-11-29 10:21:48'),('12345678','sma aja','$2a$10$NIwTnRBy05tndsgVmHU1LOeFY8uVa00x8oiaqLvB1DnMaeql4WQKm',0,'approved','all','teguh.5233151037@mhs.unimed.ac.id','123443343',NULL,'2026-11-30 18:14:36','2026-11-30 11:12:27','2026-11-30 11:14:50');
/*!40000 ALTER TABLE `schools` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_application_access`
--

DROP TABLE IF EXISTS `user_application_access`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_application_access` (
  `user_id` varchar(36) NOT NULL,
  `application_id` varchar(255) NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`,`application_id`),
  KEY `application_id` (`application_id`),
  CONSTRAINT `user_application_access_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `user_application_access_ibfk_2` FOREIGN KEY (`application_id`) REFERENCES `applications` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_application_access`
--

LOCK TABLES `user_application_access` WRITE;
/*!40000 ALTER TABLE `user_application_access` DISABLE KEYS */;
/*!40000 ALTER TABLE `user_application_access` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` varchar(36) NOT NULL,
  `full_name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `institution` varchar(255) NOT NULL DEFAULT '',
  `nip` varchar(50) NOT NULL DEFAULT '',
  `password` varchar(255) NOT NULL,
  `password_change_required` tinyint(1) NOT NULL DEFAULT '0',
  `role` enum('superadmin','admin','staff') NOT NULL DEFAULT 'staff',
  `status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  KEY `idx_users_created_id` (`created_at`,`id`),
  KEY `idx_users_status_created_id` (`status`,`created_at`,`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES ('cb734e8d-2d89-4d7a-b3e3-664972e249e4','unimex','teguh.5233151037@mhs.unimed.ac.id','Bidang SMA','','$2a$10$keJG4OGyHIIb6feEyW8XWuuy2/d35J9Sp/uuqNwq0/DKV6uogE4VO',0,'admin','approved','2026-11-30 10:52:12','2026-11-30 10:54:30'),('usr-1790242403755','superadmin','superduper@admin.id','','','$2a$10$oag2W82c8FWuDDfaLISai.5tb93R7sJdBsyVyoxyVvRGHxH64QkzS',0,'superadmin','approved','2026-09-24 09:33:23','2026-11-15 08:32:20'),('usr-1790252152360','tes','tesku@gmail.com','','','$2a$10$0xlrAkGV43tVBhX55qX7GOsL1RB461losR85iZU5ozQ1hzbpSeMUS',1,'admin','approved','2026-09-24 12:15:52','2026-11-30 10:59:29');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-11-30 18:39:33
