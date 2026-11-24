import apiClient from "./apiClient";

export interface Goal {
    id: string,
    name: string,
    description: string,
    targetDate: string,
    targetAmount: number,
    savedAmount: number,
    isAchieved: boolean
};

export interface Contribution {
    amount: number,
    accountId?: string | null,
    date?: string | null,
    description?: string | null
};

export const getGoals = async (userId: string) => {
    const response = await apiClient.get(`/goals/${userId}`);
    return response.data;
};

export const createGoal = async (goal: Goal) => {
    const response = await apiClient.post('/goals', goal);
    return response.data;
};

export const deleteGoal = async (id: string) => {
    const response = await apiClient.delete(`/goals/${id}`);
    return response.data;
};

export const contributeToGoal = async (id: string, contribution: Contribution) => {
    const response = await apiClient.post(`/goals/${id}/contribute`, contribution);
    return response.data;
};

export const getCurrentBalance = async (userId: string) => {
    const response = await apiClient.get(`/goals/balance/${userId}`);
    return response.data;
};
