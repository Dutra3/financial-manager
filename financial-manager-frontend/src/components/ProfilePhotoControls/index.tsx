import { useRef, useState } from "react";
import { Alert, Box, Button } from "@mui/material";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteProfilePhoto, uploadProfilePhoto } from "../../api/profileApi";
import { PROFILE_PHOTO_KEY } from "../../hooks/useProfilePhotoUrl";
import { resizeToJpeg } from "../../utils/image";
import { getErrorMessage } from "../../utils/errors";

interface ProfilePhotoControlsProps {
    hasPhoto: boolean;
}

const ProfilePhotoControls = ({ hasPhoto }: ProfilePhotoControlsProps) => {
    const queryClient = useQueryClient();
    const inputRef = useRef<HTMLInputElement>(null);
    const [error, setError] = useState("");

    const refresh = () => queryClient.invalidateQueries({ queryKey: PROFILE_PHOTO_KEY });

    const upload = useMutation({
        mutationFn: async (file: File) => {
            if (!file.type.startsWith("image/") || file.type === "image/svg+xml") {
                throw new Error("Choose a JPEG, PNG or WebP image.");
            }
            const photo = await resizeToJpeg(file).catch(() => {
                throw new Error("Could not read this image. Try a JPEG or PNG.");
            });
            await uploadProfilePhoto(photo);
        },
        onSuccess: () => { setError(""); refresh(); },
        onError: (err) => setError(getErrorMessage(err, "Failed to upload photo")),
    });

    const remove = useMutation({
        mutationFn: deleteProfilePhoto,
        onSuccess: () => { setError(""); refresh(); },
        onError: (err) => setError(getErrorMessage(err, "Failed to remove photo")),
    });

    return (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 1, alignItems: { xs: "center", sm: "flex-start" } }}>
            <Box sx={{ display: "flex", gap: 1 }}>
                <Button size="small" variant="outlined" disabled={upload.isPending} onClick={() => inputRef.current?.click()}
                    sx={{ color: "var(--text-color)", borderColor: "var(--text-color)" }}>
                    {upload.isPending ? "Uploading..." : hasPhoto ? "Change photo" : "Add photo"}
                </Button>
                {hasPhoto && (
                    <Button size="small" color="error" disabled={remove.isPending} onClick={() => remove.mutate()}>
                        Remove photo
                    </Button>
                )}
            </Box>
            <input
                ref={inputRef}
                hidden
                type="file"
                accept="image/jpeg,image/png,image/webp"
                data-testid="profile-photo-input"
                onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) upload.mutate(file); }}
            />
            {error && <Alert severity="error">{error}</Alert>}
        </Box>
    );
};

export { ProfilePhotoControls };
