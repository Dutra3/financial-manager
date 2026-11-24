-- Money and domain CHECK constraints.
-- Sign conventions: gd_transaction.amount is always positive; direction is
-- derived from the category type (DEBIT subtracts, CREDIT adds).

ALTER TABLE gd_transaction
    ADD CONSTRAINT ck_gd_transaction_amount_positive CHECK (amount > 0);

ALTER TABLE gd_asset_transaction
    ADD CONSTRAINT ck_gd_asset_transaction_type CHECK (transaction_type IN ('BUY', 'SELL', 'DIVIDEND')),
    ADD CONSTRAINT ck_gd_asset_transaction_quantity_positive CHECK (quantity IS NULL OR quantity > 0),
    ADD CONSTRAINT ck_gd_asset_transaction_price_positive CHECK (price IS NULL OR price > 0);

ALTER TABLE gd_goal
    ADD CONSTRAINT ck_gd_goal_target_amount_positive CHECK (target_amount > 0);

ALTER TABLE gd_budget
    ADD CONSTRAINT ck_gd_budget_amount_positive CHECK (amount > 0),
    ADD CONSTRAINT ck_gd_budget_month_range CHECK (budget_month BETWEEN 1 AND 12),
    ADD CONSTRAINT ck_gd_budget_year_range CHECK (budget_year BETWEEN 1900 AND 2100);

ALTER TABLE gd_profile
    ADD CONSTRAINT ck_gd_profile_payday_range CHECK (payday BETWEEN 1 AND 31),
    ADD CONSTRAINT ck_gd_profile_nonnegative CHECK (financial_goal >= 0 AND net_salary >= 0 AND initial_balance >= 0);

ALTER TABLE gd_asset
    ADD CONSTRAINT ck_gd_asset_type CHECK (asset_type IN ('STOCK', 'REIT', 'ETF', 'BOND', 'CRYPTO')),
    ADD CONSTRAINT ck_gd_asset_price_positive CHECK (price IS NULL OR price > 0);

-- gd_account.initial_balance is intentionally unconstrained: balances are
-- derived from transactions and may legitimately go negative (overdraft).
