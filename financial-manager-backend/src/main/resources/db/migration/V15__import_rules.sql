CREATE TABLE IF NOT EXISTS gd_import_rule (
    id          uuid          NOT NULL,
    user_id     uuid          NOT NULL,
    account_id  uuid,
    match_type  varchar(10)   NOT NULL,
    pattern     varchar(100)  NOT NULL,
    direction   varchar(10)   NOT NULL DEFAULT 'ANY',
    category_id uuid          NOT NULL,
    created_at  timestamp,
    updated_at  timestamp,
    deleted_at  timestamp,
    CONSTRAINT gd_import_rule_pkey PRIMARY KEY (id),
    CONSTRAINT fk_gd_import_rule_user FOREIGN KEY (user_id) REFERENCES gd_user (id),
    CONSTRAINT fk_gd_import_rule_account FOREIGN KEY (account_id) REFERENCES gd_account (id),
    CONSTRAINT fk_gd_import_rule_category FOREIGN KEY (category_id) REFERENCES gd_category (id),
    CONSTRAINT ck_gd_import_rule_match CHECK (match_type IN ('MEMO', 'TRNTYPE')),
    CONSTRAINT ck_gd_import_rule_direction CHECK (direction IN ('ANY', 'DEBIT', 'CREDIT'))
);

CREATE INDEX IF NOT EXISTS idx_gd_import_rule_user ON gd_import_rule (user_id) WHERE deleted_at IS NULL;
