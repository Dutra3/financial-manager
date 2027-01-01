import apiClient from "./apiClient";

export interface Transaction {
    id: string,
    name: string,
    description: string,
    amount: number,
    paymentDate: string,
    categoryId: string,
    userId: string,
    accountId?: string | null,
    recurringGroupId?: string | null
};

export interface TransactionResponse {
    id: string,
    name: string,
    description: string,
    amount: number,
    paymentDate: string,
    type: string,
    category: string,
    accountId?: string | null,
    recurringGroupId?: string | null
};

export interface Page<T> {
    content: T[],
    totalElements: number,
    totalPages: number,
    number: number,
    size: number
};

export const getTransactions = async (userId: string, signal?: AbortSignal): Promise<TransactionResponse[]> => {
    const response = await apiClient.get(`/transactions/${userId}`, {
        signal,
        params: { page: 0, size: 100, sort: "paymentDate,desc" },
    });
    return response.data.content;
};

export const createTransaction = async (transaction: Transaction) => {
    const response = await apiClient.post('/transactions', transaction);
    return response.data;
};

export const updateTransaction = async (id: string, transaction: Transaction) => {
    const response = await apiClient.put(`/transactions/${id}`, transaction);
    return response.data;
};

export interface RecurringTransaction {
    name: string,
    description: string,
    amount: number,
    firstPaymentDate: string,
    categoryId: string,
    accountId?: string | null,
    occurrences: number,
    frequency: string
};

export const createRecurringTransactions = async (payload: RecurringTransaction) => {
    const response = await apiClient.post('/transactions/recurring', payload);
    return response.data;
};

export const deleteRecurringGroup = async (groupId: string, fromDate?: string) => {
    const response = await apiClient.delete(`/transactions/recurring/${groupId}`, {
        params: fromDate ? { fromDate } : {},
    });
    return response.data;
};

export interface RecurringSeriesUpdate {
    name: string,
    description: string,
    amount: number,
    categoryId: string,
    accountId?: string | null,
    fromDate?: string | null
};

export const updateRecurringGroup = async (groupId: string, payload: RecurringSeriesUpdate) => {
    const response = await apiClient.put(`/transactions/recurring/${groupId}`, payload);
    return response.data;
};

export const deleteTransaction = async (id: string) => {
    const response = await apiClient.delete(`/transactions/${id}`);
    return response.data;
};

export interface ImportRow {
    name: string,
    description: string,
    amount: number,
    paymentDate: string,
    categoryId: string,
    externalId?: string | null
};

export const importTransactions = async (payload: { accountId: string, rows: ImportRow[] }): Promise<{ imported: number, skipped: number }> => {
    const response = await apiClient.post('/transactions/import', payload);
    return response.data;
};
