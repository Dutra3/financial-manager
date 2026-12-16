import React, { useState, useEffect } from 'react';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getMyProfile, updateProfile } from '../../api/profileApi';
import { logout } from '../../utils/auth';
import { applyTheme, getStoredTheme, ThemeMode } from '../../utils/theme';
import "./Header.css";

interface HeaderProps {
    title: string;
}

const Header: React.FC<HeaderProps> = ({ title }) => {
    const queryClient = useQueryClient();
    const [isDarkMode, setIsDarkMode] = useState(() => getStoredTheme() === 'dark');

    const { data: profile } = useQuery({
        queryKey: ["profile", "me"],
        queryFn: getMyProfile,
        retry: false,
        staleTime: 5 * 60 * 1000,
    });

    const themeMutation = useMutation({
        mutationFn: (theme: string) => {
            if (!profile) return Promise.resolve();
            return updateProfile(profile.id, { ...profile, theme });
        },
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ["profile", "me"] }),
    });

    useEffect(() => {
        applyTheme(getStoredTheme());
    }, []);

    useEffect(() => {
        if (profile?.theme === 'dark' || profile?.theme === 'light') {
            applyTheme(profile.theme as ThemeMode);
            setIsDarkMode(profile.theme === 'dark');
        }
    }, [profile]);

    const toggleTheme = () => {
        const next: ThemeMode = isDarkMode ? 'light' : 'dark';
        applyTheme(next);
        setIsDarkMode(!isDarkMode);
        themeMutation.mutate(next);
    };

    const handleLogout = () => {
        logout();
    };

    return (
        <div className="header-container">
            <div className="header-brand">
                <span>FM</span>
            </div>
            <div className="header-title">
                <h2>{title}</h2>
            </div>
            <div className="header-toggle">
                <button onClick={toggleTheme} className="theme-toggle-button">
                    {isDarkMode ? <LightModeOutlinedIcon /> : <DarkModeOutlinedIcon />}
                </button>
                <button onClick={handleLogout} className="logout-button">
                    <LogoutIcon />
                </button>
            </div>
        </div>
    );
};

export { Header };
