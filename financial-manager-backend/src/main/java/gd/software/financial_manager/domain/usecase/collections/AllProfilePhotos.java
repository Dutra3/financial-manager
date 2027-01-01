package gd.software.financial_manager.domain.usecase.collections;

import gd.software.financial_manager.domain.model.ProfilePhoto;

import java.util.Optional;
import java.util.UUID;

public interface AllProfilePhotos {

    void save(UUID profileId, ProfilePhoto photo);

    Optional<ProfilePhoto> byProfileId(UUID profileId);

    void remove(UUID profileId);
}
