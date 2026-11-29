ALTER TABLE users
  ADD KEY idx_users_created_id (created_at, id),
  ADD KEY idx_users_status_created_id (status, created_at, id);

ALTER TABLE schools
  ADD KEY idx_schools_created_npsn (created_at, npsn),
  ADD KEY idx_schools_status_created_npsn (status, created_at, npsn);

ALTER TABLE applications
  ADD KEY idx_applications_name (name);

ALTER TABLE activity_logs
  DROP INDEX idx_activity_created_at,
  ADD KEY idx_activity_created_id (created_at, id);

ALTER TABLE school_tasks
  DROP INDEX idx_school_tasks_created,
  ADD KEY idx_school_tasks_created_id (created_at, id);

ALTER TABLE school_task_recipients
  DROP INDEX idx_school_task_recipients_school_status,
  ADD KEY idx_school_task_recipient_school_status_created
    (school_npsn, status, created_at, task_id);
