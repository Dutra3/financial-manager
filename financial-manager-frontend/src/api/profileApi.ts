import apiClient from "./apiClient";

export interface Profile {
    id: string,
    name: string,
    profession: string,
    salary: number,
    payDay: number,
    initialBalance: number,
    financialGoal: number,
    currency?: string,
    theme?: string
};

export const createProfile = async (profile: Profile) => {
    const response = await apiClient.post('/profiles', profile);
    return response.data;
};

export const getProfile = async (id: string) => {
    const response = await apiClient.get(`/profiles/${id}`);
    return response.data;
};

export const getMyProfile = async (): Promise<Profile> => {
    const response = await apiClient.get('/profiles/me');
    return response.data;
};

export const updateProfile = async (id: string, profile: Profile) => {
    const response = await apiClient.put(`/profiles/${id}`, profile);
    return response.data;
};

export const getProfilePhoto = async (): Promise<Blob | null> => {
    const response = await apiClient.get('/profiles/me/photo', { responseType: 'blob' });
    return response.status === 204 || !response.data || response.data.size === 0 ? null : response.data;
};

export const uploadProfilePhoto = async (photo: Blob) => {
    const form = new FormData();
    form.append('file', photo, 'photo.jpg');
    await apiClient.put('/profiles/me/photo', form, { headers: { 'Content-Type': 'multipart/form-data' } });
};

export const deleteProfilePhoto = async () => {
    await apiClient.delete('/profiles/me/photo');
};
