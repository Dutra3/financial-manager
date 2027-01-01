ALTER TABLE gd_transaction ADD COLUMN IF NOT EXISTS external_id varchar(100);
CREATE UNIQUE INDEX IF NOT EXISTS uq_gd_transaction_external_id
    ON gd_transaction (user_id, account_id, external_id)
    WHERE external_id IS NOT NULL AND deleted_at IS NULL;
