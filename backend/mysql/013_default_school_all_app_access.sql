ALTER TABLE schools
  ADD COLUMN app_access_mode ENUM('all', 'selected') NOT NULL DEFAULT 'all'
  AFTER status;

UPDATE schools
SET app_access_mode = 'all';

DELETE FROM school_application_access;
