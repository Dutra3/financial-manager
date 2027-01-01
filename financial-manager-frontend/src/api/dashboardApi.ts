import apiClient from "./apiClient";

export interface DebitResponse {
    amount: number;
}

export interface CreditResponse {
    amount: number;
}

export const getDebits = async (userId: string, signal?: AbortSignal): Promise<DebitResponse[]> => {
    const response = await apiClient.get(`/dashboards/debits/${userId}`, { signal });
    return response.data;
};

export const getCredits = async (userId: string, signal?: AbortSignal): Promise<CreditResponse[]> => {
    const response = await apiClient.get(`/dashboards/credits/${userId}`, { signal });
    return response.data;
};

export interface NetWorth {
    accountsBalance: number,
    investmentsValue: number,
    total: number
};

export const getNetWorth = async (userId: string): Promise<NetWorth> => {
    const response = await apiClient.get(`/dashboards/net-worth/${userId}`);
    return response.data;
};

export interface CategorySpending {
    categoryName: string,
    amount: number,
    share: number
};

export interface MonthlyClosing {
    month: number,
    year: number,
    income: number,
    expenses: number,
    net: number,
    savingsRate: number,
    previousIncome: number,
    previousExpenses: number,
    transactionCount: number,
    topExpenses: CategorySpending[],
    budgetsOk: number,
    budgetsWarning: number,
    budgetsExceeded: number
};

export const getMonthlyClosing = async (userId: string, month: number, year: number): Promise<MonthlyClosing> => {
    const response = await apiClient.get(`/dashboards/monthly-closing/${userId}`, { params: { month, year } });
    return response.data;
};

export interface ArchivedClosing {
    id: string,
    month: number,
    year: number,
    closedAt: string,
    summary: MonthlyClosing
};

export const archiveMonth = async (userId: string, month: number, year: number): Promise<ArchivedClosing> => {
    const response = await apiClient.post(`/dashboards/monthly-closing/${userId}/archive`, null, { params: { month, year } });
    return response.data;
};

export const getArchivedClosings = async (userId: string): Promise<ArchivedClosing[]> => {
    const response = await apiClient.get(`/dashboards/monthly-closing/archived/${userId}`);
    return response.data;
};

export const reopenMonth = async (userId: string, month: number, year: number) => {
    await apiClient.delete(`/dashboards/monthly-closing/archived/${userId}/${month}/${year}`);
};
