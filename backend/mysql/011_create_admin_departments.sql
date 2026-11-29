CREATE TABLE IF NOT EXISTS admin_departments (
  name VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT IGNORE INTO admin_departments (name) VALUES
  ('Bidang SMA'),
  ('Bidang SMK'),
  ('Tata Usaha');

INSERT IGNORE INTO admin_departments (name)
SELECT DISTINCT TRIM(institution)
FROM users
WHERE role = 'admin'
  AND institution IS NOT NULL
  AND TRIM(institution) <> '';
