-- Payday is optional; an empty value means the first day of the month.
UPDATE gd_profile SET payday = 1 WHERE payday < 1;
ALTER TABLE gd_profile DROP CONSTRAINT IF EXISTS ck_gd_profile_payday_range;
ALTER TABLE gd_profile ADD CONSTRAINT ck_gd_profile_payday_range CHECK (payday BETWEEN 1 AND 31);
