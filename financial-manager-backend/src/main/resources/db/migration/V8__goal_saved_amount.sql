ALTER TABLE gd_goal
    ADD COLUMN saved_amount numeric(13, 4) NOT NULL DEFAULT 0,
    ADD CONSTRAINT ck_gd_goal_saved_amount_nonnegative CHECK (saved_amount >= 0);
