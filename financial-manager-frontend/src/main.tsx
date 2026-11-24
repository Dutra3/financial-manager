import React, { useEffect, useMemo, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { Routes } from './routes/Routes';
import { GoogleOAuthProvider } from "@react-oauth/google"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import { applyTheme, getStoredTheme, ThemeMode } from "./utils/theme";
import "./global.css";

applyTheme(getStoredTheme());

const queryClient = new QueryClient({
	defaultOptions: {
		queries: {
			retry: 1,
			refetchOnWindowFocus: false,
			staleTime: 30_000,
		},
	},
});

const buildTheme = (mode: ThemeMode) => createTheme({
	palette: {
		mode,
		primary: { main: "#2a56e9" },
	},
	shape: {
		borderRadius: 10,
	},
	typography: {
		button: {
			textTransform: "none",
			fontWeight: 600,
		},
	},
	components: {
		MuiButton: {
			defaultProps: {
				size: "medium",
				disableElevation: true,
			},
			styleOverrides: {
				root: {
					borderRadius: 8,
					paddingLeft: 16,
					paddingRight: 16,
				},
			},
		},
		MuiPaper: {
			styleOverrides: {
				root: {
					backgroundImage: "none",
				},
			},
		},
	},
});

const ThemeModeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
	const [mode, setMode] = useState<ThemeMode>(getStoredTheme());

	useEffect(() => {
		const handler = () => setMode(getStoredTheme());
		window.addEventListener("themechange", handler);
		return () => window.removeEventListener("themechange", handler);
	}, []);

	const theme = useMemo(() => buildTheme(mode), [mode]);

	return <ThemeProvider theme={theme}>{children}</ThemeProvider>;
};

ReactDOM.createRoot(document.getElementById('root')!).render(
	<GoogleOAuthProvider clientId='528599693427-r4u7o6atffjr6k7k5r5itdvtq6vr48an.apps.googleusercontent.com'>
		<QueryClientProvider client={queryClient}>
			<ThemeModeProvider>
				<LocalizationProvider dateAdapter={AdapterDateFns}>
					<React.StrictMode>
						<Routes />
					</React.StrictMode>
				</LocalizationProvider>
			</ThemeModeProvider>
		</QueryClientProvider>
	</GoogleOAuthProvider>
)
