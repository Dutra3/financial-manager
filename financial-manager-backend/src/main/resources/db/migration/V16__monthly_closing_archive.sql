CREATE TABLE IF NOT EXISTS gd_monthly_closing (
    id         uuid          NOT NULL,
    user_id    uuid          NOT NULL,
    month      integer       NOT NULL,
    year       integer       NOT NULL,
    payload    varchar(32000) NOT NULL,
    closed_at  timestamp     NOT NULL,
    created_at timestamp,
    updated_at timestamp,
    deleted_at timestamp,
    CONSTRAINT gd_monthly_closing_pkey PRIMARY KEY (id),
    CONSTRAINT uq_gd_monthly_closing_user_month UNIQUE (user_id, month, year),
    CONSTRAINT fk_gd_monthly_closing_user FOREIGN KEY (user_id) REFERENCES gd_user (id),
    CONSTRAINT ck_gd_monthly_closing_month CHECK (month BETWEEN 1 AND 12)
);
