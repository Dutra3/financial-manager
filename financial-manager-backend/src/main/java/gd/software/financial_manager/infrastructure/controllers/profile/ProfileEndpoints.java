package gd.software.financial_manager.infrastructure.controllers.profile;

import gd.software.financial_manager.domain.model.Profile;
import gd.software.financial_manager.domain.usecase.profile.CreateProfile;
import gd.software.financial_manager.domain.usecase.profile.FetchProfile;
import gd.software.financial_manager.domain.usecase.profile.ProfilePhotos;
import gd.software.financial_manager.domain.usecase.profile.UpdateProfile;
import gd.software.financial_manager.infrastructure.converts.DtoToProfile;
import gd.software.financial_manager.infrastructure.converts.ProfileToDTO;
import gd.software.financial_manager.infrastructure.dtos.ProfileDTO;
import gd.software.financial_manager.infrastructure.utils.SecurityUtils;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

import java.util.UUID;

@RestController
@RequestMapping("/profiles")
public class ProfileEndpoints {

    private static final Logger logger = LoggerFactory.getLogger(ProfileEndpoints.class);

    @Autowired
    private CreateProfile createProfile;

    @Autowired
    private FetchProfile fetchProfile;

    @Autowired
    private UpdateProfile updateProfile;

    @Autowired
    private ProfilePhotos profilePhotos;

    @PostMapping
    public ResponseEntity<ProfileDTO> save(@Valid @RequestBody ProfileDTO profileDTO) {
        Profile profile = DtoToProfile.convert(profileDTO);
        profile.setUserId(SecurityUtils.currentUserId());
        Profile savedProfile = createProfile.use(profile);

        return ResponseEntity.status(HttpStatus.CREATED).body(ProfileToDTO.convert(savedProfile));
    }

    @GetMapping("/me")
    public ResponseEntity<ProfileDTO> fetchMyProfile() {
        UUID userId = SecurityUtils.currentUserId();
        Profile profile = fetchProfile.byUser(userId);
        return ResponseEntity.ok(ProfileToDTO.convert(profile));
    }

    @PutMapping(value = "/me/photo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Void> uploadPhoto(@RequestParam("file") MultipartFile file) throws IOException {
        profilePhotos.save(SecurityUtils.currentUserId(), file.getBytes());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me/photo")
    public ResponseEntity<byte[]> fetchPhoto() {
        return profilePhotos.fetch(SecurityUtils.currentUserId())
                .map(photo -> ResponseEntity.ok()
                        .contentType(MediaType.parseMediaType(photo.contentType()))
                        .cacheControl(CacheControl.noCache().cachePrivate())
                        .body(photo.data()))
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @DeleteMapping("/me/photo")
    public ResponseEntity<Void> deletePhoto() {
        profilePhotos.remove(SecurityUtils.currentUserId());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProfileDTO> fetchProfile(@PathVariable UUID id) {
        Profile profile = fetchProfile.by(id);
        SecurityUtils.requireOwner(profile.userId());
        return ResponseEntity.ok(ProfileToDTO.convert(profile));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ProfileDTO> updateProfile(@PathVariable UUID id, @Valid @RequestBody ProfileDTO profileDTO) {
        Profile profile = DtoToProfile.convert(profileDTO);
        Profile updatedProfile = updateProfile.use(id, profile);
        return ResponseEntity.ok(ProfileToDTO.convert(updatedProfile));
    }
}
