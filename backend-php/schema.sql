-- AzmoonNegar MySQL Schema v0.2.7
CREATE DATABASE IF NOT EXISTS azmoon_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE azmoon_db;

CREATE TABLE IF NOT EXISTS exam_questions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  subject VARCHAR(60) DEFAULT 'general',
  question_type VARCHAR(60) DEFAULT 'descriptive',
  score DECIMAL(5,2) DEFAULT 2.00,
  answer_lines INT DEFAULT 2,
  body_html LONGTEXT NOT NULL,
  answer_html LONGTEXT NULL,
  editor_version VARCHAR(20) DEFAULT '0.2.7',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
