import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import { Menu, MenuItem, ListItemIcon } from '@mui/material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getMyProfile, updateProfile } from '../../api/profileApi';
import { logout, getUserEmail } from '../../utils/auth';
import { Avatar } from '../Avatar';
import { useProfilePhotoUrl } from '../../hooks/useProfilePhotoUrl';
import { applyTheme, getStoredTheme, ThemeMode } from '../../utils/theme';
import "./Header.css";

interface HeaderProps {
    kicker: string;
    title: string;
    subtitle?: string;
    actions?: React.ReactNode;
}

const Header: React.FC<HeaderProps> = ({ kicker, title, subtitle, actions }) => {
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const [isDarkMode, setIsDarkMode] = useState(() => getStoredTheme() === 'dark');
    const photoUrl = useProfilePhotoUrl();
    const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);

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

    const goToProfile = () => {
        setMenuAnchor(null);
        navigate("/profile");
    };

    return (
        <>
            <div className="header-container">
                <div className="header-brand">
                    <span>FM</span>
                </div>
                <nav className="header-breadcrumb" aria-label="Breadcrumb">
                    <button type="button" className="breadcrumb-root" onClick={() => navigate("/")}>Financial Manager</button>
                    <span className="breadcrumb-sep">/</span>
                    <span className="breadcrumb-current">{title}</span>
                </nav>
                <div className="header-toggle">
                    <button onClick={toggleTheme} className="theme-toggle-button" aria-label="Toggle theme">
                        {isDarkMode ? <LightModeOutlinedIcon /> : <DarkModeOutlinedIcon />}
                    </button>
                    <button
                        type="button"
                        className="header-avatar"
                        aria-label="User menu"
                        aria-haspopup="menu"
                        onClick={(e) => setMenuAnchor(e.currentTarget)}
                    >
                        <Avatar name={profile?.name} email={getUserEmail()} photoUrl={photoUrl} />
                    </button>
                    <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)}>
                        <MenuItem onClick={goToProfile}>
                            <ListItemIcon><PersonOutlineIcon fontSize="small" /></ListItemIcon>
                            Perfil
                        </MenuItem>
                        <MenuItem onClick={logout}>
                            <ListItemIcon><LogoutIcon fontSize="small" /></ListItemIcon>
                            Sair
                        </MenuItem>
                    </Menu>
                </div>
            </div>
            <div className="page-heading">
                <div className="page-heading-text">
                    <span className="page-kicker">{kicker}</span>
                    <h1 className="page-title">{title}</h1>
                    {subtitle && <p className="page-subtitle">{subtitle}</p>}
                </div>
                {actions && <div className="page-actions">{actions}</div>}
            </div>
        </>
    );
};

export { Header };
