import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getProfilePhoto } from "../api/profileApi";

export const PROFILE_PHOTO_KEY = ["profile", "photo"];

export const useProfilePhotoUrl = (): string | null => {
    const { data: blob } = useQuery({
        queryKey: PROFILE_PHOTO_KEY,
        queryFn: getProfilePhoto,
        retry: false,
        staleTime: 5 * 60 * 1000,
    });
    const [url, setUrl] = useState<string | null>(null);

    useEffect(() => {
        if (!blob) {
            setUrl(null);
            return;
        }
        const objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
        return () => URL.revokeObjectURL(objectUrl);
    }, [blob]);

    return url;
};
