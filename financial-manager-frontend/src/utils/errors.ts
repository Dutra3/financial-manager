export const getErrorMessage = (err: any, fallback: string): string => {
    return err?.response?.data?.message
        || err?.response?.data?.error
        || (err?.message && !err.message.startsWith("Request failed") ? err.message : null)
        || fallback;
};
