package gd.software.financial_manager.domain.usecase.profile;

import gd.software.financial_manager.domain.model.Profile;
import gd.software.financial_manager.domain.model.ProfilePhoto;
import gd.software.financial_manager.domain.usecase.collections.AllProfilePhotos;
import jakarta.persistence.EntityNotFoundException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProfilePhotosTest {

    @Mock
    private AllProfilePhotos allProfilePhotos;

    @Mock
    private FetchProfile fetchProfile;

    @InjectMocks
    private ProfilePhotos profilePhotos;

    private static final UUID USER_ID = UUID.randomUUID();
    private static final UUID PROFILE_ID = UUID.randomUUID();

    private static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0, 0x10};
    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0};
    private static final byte[] WEBP = {'R', 'I', 'F', 'F', 1, 2, 3, 4, 'W', 'E', 'B', 'P'};

    private void profileExists() {
        when(fetchProfile.byUser(USER_ID)).thenReturn(new Profile(PROFILE_ID, "Ana Souza", "Dev",
                BigDecimal.ONE, 5, BigDecimal.ZERO, BigDecimal.ONE));
    }

    @Test
    void should_detect_the_type_from_the_bytes() {
        profileExists();
        ArgumentCaptor<ProfilePhoto> saved = ArgumentCaptor.forClass(ProfilePhoto.class);

        profilePhotos.save(USER_ID, JPEG);
        profilePhotos.save(USER_ID, PNG);
        profilePhotos.save(USER_ID, WEBP);

        verify(allProfilePhotos, org.mockito.Mockito.times(3)).save(org.mockito.ArgumentMatchers.eq(PROFILE_ID), saved.capture());
        assertThat(saved.getAllValues()).extracting(ProfilePhoto::contentType)
                .containsExactly("image/jpeg", "image/png", "image/webp");
    }

    @Test
    void should_reject_svg_html_and_other_non_raster_content() {
        byte[] svg = "<svg xmlns=\"http://www.w3.org/2000/svg\"><script>alert(1)</script></svg>".getBytes();

        assertThatThrownBy(() -> profilePhotos.save(USER_ID, svg)).isInstanceOf(IllegalArgumentException.class);
        verify(allProfilePhotos, never()).save(any(), any());
    }

    @Test
    void should_reject_empty_and_oversized_files() {
        assertThatThrownBy(() -> profilePhotos.save(USER_ID, new byte[0])).isInstanceOf(IllegalArgumentException.class);
        byte[] big = new byte[ProfilePhotos.MAX_BYTES + 1];
        big[0] = (byte) 0xFF; big[1] = (byte) 0xD8; big[2] = (byte) 0xFF;
        assertThatThrownBy(() -> profilePhotos.save(USER_ID, big)).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void should_fail_when_the_user_has_no_profile() {
        when(fetchProfile.byUser(USER_ID)).thenThrow(new EntityNotFoundException("no profile"));

        assertThatThrownBy(() -> profilePhotos.save(USER_ID, JPEG)).isInstanceOf(EntityNotFoundException.class);
    }

    @Test
    void should_return_empty_when_there_is_no_photo_and_remove_by_profile() {
        profileExists();
        when(allProfilePhotos.byProfileId(PROFILE_ID)).thenReturn(Optional.empty());

        assertThat(profilePhotos.fetch(USER_ID)).isEmpty();
        profilePhotos.remove(USER_ID);
        verify(allProfilePhotos).remove(PROFILE_ID);
    }
}
