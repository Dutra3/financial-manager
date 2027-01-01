package gd.software.financial_manager.domain.usecase.profile;

import gd.software.financial_manager.domain.model.Profile;
import gd.software.financial_manager.domain.model.ProfilePhoto;
import gd.software.financial_manager.domain.usecase.collections.AllProfilePhotos;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.Arrays;
import java.util.Optional;
import java.util.UUID;

@Service
public class ProfilePhotos {

    private static final Logger logger = LoggerFactory.getLogger(ProfilePhotos.class);
    public static final int MAX_BYTES = 1_000_000;

    private final AllProfilePhotos allProfilePhotos;
    private final FetchProfile fetchProfile;

    public ProfilePhotos(AllProfilePhotos allProfilePhotos, FetchProfile fetchProfile) {
        this.allProfilePhotos = allProfilePhotos;
        this.fetchProfile = fetchProfile;
    }

    public void save(UUID userId, byte[] data) {
        if (data == null || data.length == 0) {
            throw new IllegalArgumentException("The photo file is empty.");
        }
        if (data.length > MAX_BYTES) {
            throw new IllegalArgumentException("The photo must be at most 1 MB.");
        }
        // The type comes from the bytes, never from the client header: the stored value is
        // served back as-is, so only real raster images are accepted (no SVG/HTML).
        String contentType = detectImageType(data)
                .orElseThrow(() -> new IllegalArgumentException("The photo must be a JPEG, PNG or WebP image."));

        Profile profile = fetchProfile.byUser(userId);
        allProfilePhotos.save(profile.id(), new ProfilePhoto(contentType, data));
        logger.info("Saved profile photo ({} bytes, {}) for user {}.", data.length, contentType, userId);
    }

    public Optional<ProfilePhoto> fetch(UUID userId) {
        return allProfilePhotos.byProfileId(fetchProfile.byUser(userId).id());
    }

    public void remove(UUID userId) {
        allProfilePhotos.remove(fetchProfile.byUser(userId).id());
        logger.info("Removed profile photo for user {}.", userId);
    }

    static Optional<String> detectImageType(byte[] d) {
        if (d.length >= 3 && (d[0] & 0xFF) == 0xFF && (d[1] & 0xFF) == 0xD8 && (d[2] & 0xFF) == 0xFF) {
            return Optional.of("image/jpeg");
        }
        if (d.length >= 8 && Arrays.equals(Arrays.copyOf(d, 8),
                new byte[]{(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A})) {
            return Optional.of("image/png");
        }
        if (d.length >= 12 && d[0] == 'R' && d[1] == 'I' && d[2] == 'F' && d[3] == 'F'
                && d[8] == 'W' && d[9] == 'E' && d[10] == 'B' && d[11] == 'P') {
            return Optional.of("image/webp");
        }
        return Optional.empty();
    }
}
