import apiClient from "./apiClient";

export type RuleMatchType = "MEMO" | "TRNTYPE";
export type RuleDirection = "ANY" | "DEBIT" | "CREDIT";

export interface ImportRule {
    id: string;
    accountId: string | null;
    matchType: RuleMatchType;
    pattern: string;
    direction: RuleDirection;
    categoryId: string;
}

export const getImportRules = async (accountId?: string): Promise<ImportRule[]> => {
    const response = await apiClient.get('/import-rules', { params: accountId ? { accountId } : {} });
    return response.data;
};

export const createImportRule = async (rule: Omit<ImportRule, "id">): Promise<ImportRule> => {
    const response = await apiClient.post('/import-rules', rule);
    return response.data;
};

export const deleteImportRule = async (id: string) => {
    await apiClient.delete(`/import-rules/${id}`);
};
