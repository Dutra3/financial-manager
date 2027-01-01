const firstLetter = (value: string) => value.charAt(0).toUpperCase();

// Initials of first and last word of the name; without a name, falls back to the
// e-mail's local part (two letters when it has separators like "ana.souza").
export const getInitials = (name?: string | null, email?: string | null): string => {
    const words = (name ?? "").split(/\s+/).filter(Boolean);
    if (words.length > 0) {
        return words.length === 1 ? firstLetter(words[0]) : firstLetter(words[0]) + firstLetter(words[words.length - 1]);
    }
    const parts = (email ?? "").split("@")[0].split(/[._\-+]+/).filter(Boolean);
    if (parts.length > 0) {
        return parts.length === 1 ? firstLetter(parts[0]) : firstLetter(parts[0]) + firstLetter(parts[1]);
    }
    return "?";
};
