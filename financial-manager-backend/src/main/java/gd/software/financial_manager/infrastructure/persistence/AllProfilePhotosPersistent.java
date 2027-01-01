package gd.software.financial_manager.infrastructure.persistence;

import gd.software.financial_manager.domain.model.ProfilePhoto;
import gd.software.financial_manager.domain.usecase.collections.AllProfilePhotos;
import gd.software.financial_manager.infrastructure.persistence.relational.ProfilePhotoRow;
import gd.software.financial_manager.infrastructure.persistence.repository.ProfilePhotoRepository;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

@Component
public class AllProfilePhotosPersistent implements AllProfilePhotos {

    private final ProfilePhotoRepository repository;

    public AllProfilePhotosPersistent(ProfilePhotoRepository repository) {
        this.repository = repository;
    }

    @Override
    public void save(UUID profileId, ProfilePhoto photo) {
        repository.save(new ProfilePhotoRow(profileId, photo.contentType(), photo.data(), Instant.now()));
    }

    @Override
    public Optional<ProfilePhoto> byProfileId(UUID profileId) {
        return repository.findById(profileId).map(row -> new ProfilePhoto(row.getContentType(), row.getData()));
    }

    @Override
    public void remove(UUID profileId) {
        repository.deleteById(profileId);
    }
}
