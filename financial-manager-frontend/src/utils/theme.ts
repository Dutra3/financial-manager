export type ThemeMode = "light" | "dark";

export const getStoredTheme = (): ThemeMode => {
    const stored = localStorage.getItem("theme");
    if (stored === "light" || stored === "dark") return stored;
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

export const applyTheme = (theme: ThemeMode) => {
    document.body.classList.toggle("dark-theme", theme === "dark");
    document.body.classList.toggle("light-theme", theme !== "dark");
    localStorage.setItem("theme", theme);
    window.dispatchEvent(new Event("themechange"));
};
