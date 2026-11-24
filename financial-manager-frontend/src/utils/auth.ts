import { logoutSession } from '../api/authApi';

export const getUserId = (): string => {
    const userId = localStorage.getItem('userId');
    if (!userId) {
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        if (window.location.pathname !== '/login') {
            window.location.href = '/login';
        }
        return '';
    }
    return userId;
};

export const saveSession = (userId: string, email?: string): void => {
    localStorage.setItem('userId', userId);
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    if (email) {
        localStorage.setItem('userEmail', email);
    }
};

export const getUserEmail = (): string => {
    return localStorage.getItem('userEmail') || '';
};

export const logout = (): void => {
    logoutSession().catch(() => {});
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('userId');
    localStorage.removeItem('userEmail');
    localStorage.removeItem('googleAuthToken');
    window.location.href = '/login';
};
