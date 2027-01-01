-- Payday is optional: 0 means "not set".
ALTER TABLE gd_profile DROP CONSTRAINT IF EXISTS ck_gd_profile_payday_range;
ALTER TABLE gd_profile ADD CONSTRAINT ck_gd_profile_payday_range CHECK (payday BETWEEN 0 AND 31);
