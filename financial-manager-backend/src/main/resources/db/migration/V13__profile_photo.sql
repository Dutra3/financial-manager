CREATE TABLE IF NOT EXISTS gd_profile_photo (
    profile_id   uuid         NOT NULL,
    content_type varchar(50)  NOT NULL,
    data         bytea        NOT NULL,
    updated_at   timestamp    NOT NULL,
    CONSTRAINT gd_profile_photo_pkey PRIMARY KEY (profile_id),
    CONSTRAINT fk_gd_profile_photo_profile FOREIGN KEY (profile_id) REFERENCES gd_profile (id) ON DELETE CASCADE
);
