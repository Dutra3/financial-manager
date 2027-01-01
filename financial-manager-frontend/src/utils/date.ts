// Backend dates are calendar dates (YYYY-MM-DD) with no timezone. `new Date("2026-11-01")`
// parses them as UTC midnight, which is the previous day in negative-offset timezones
// (e.g. Brazil) and can even push the date into the previous month.
export const parseLocalDate = (value: string): Date => {
    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
    return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : new Date(value);
};
