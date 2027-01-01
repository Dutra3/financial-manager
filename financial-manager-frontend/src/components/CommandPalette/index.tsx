import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogContent, InputBase, List, ListItemButton, ListItemIcon, ListItemText, Typography } from "@mui/material";
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import EventAvailableOutlinedIcon from '@mui/icons-material/EventAvailableOutlined';
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import PaidOutlinedIcon from "@mui/icons-material/PaidOutlined";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import AccountCircleOutlinedIcon from "@mui/icons-material/AccountCircleOutlined";
import FlagOutlinedIcon from "@mui/icons-material/FlagOutlined";
import AccountBalanceOutlinedIcon from "@mui/icons-material/AccountBalanceOutlined";
import SearchIcon from "@mui/icons-material/Search";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import { useQuery } from "@tanstack/react-query";
import { getTransactions, TransactionResponse } from "../../api/transactionApi";
import { getUserId } from "../../utils/auth";

interface Command {
    id: string;
    label: string;
    hint?: string;
    icon: React.ReactNode;
    action: () => void;
}

const CommandPalette = () => {
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState(0);

    const isAuthenticated = !!localStorage.getItem("userId");

    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                if (localStorage.getItem("userId")) setOpen((prev) => !prev);
            }
        };
        window.addEventListener("keydown", handler);
        return () => window.removeEventListener("keydown", handler);
    }, []);

    const { data: transactions = [] } = useQuery<TransactionResponse[]>({
        queryKey: ["transactions", isAuthenticated ? getUserId() : "anon"],
        queryFn: ({ signal }) => getTransactions(getUserId(), signal),
        enabled: open && isAuthenticated,
        staleTime: 30_000,
    });

    const commands = useMemo<Command[]>(() => [
        { id: "nav-dashboard", label: "Go to Dashboard", icon: <HomeOutlinedIcon fontSize="small" />, action: () => navigate("/") },
        { id: "nav-transactions", label: "Go to Transactions", icon: <PaidOutlinedIcon fontSize="small" />, action: () => navigate("/transactions") },
        { id: "nav-wallet", label: "Go to Wallet", icon: <AccountBalanceWalletOutlinedIcon fontSize="small" />, action: () => navigate("/wallet") },
        { id: "nav-goals", label: "Go to Goals", icon: <FlagOutlinedIcon fontSize="small" />, action: () => navigate("/goals") },
        { id: "nav-budgets", label: "Go to Budgets", icon: <AccountBalanceOutlinedIcon fontSize="small" />, action: () => navigate("/budgets") },
        { id: "nav-calendar", label: "Go to Calendar", icon: <CalendarMonthOutlinedIcon fontSize="small" />, action: () => navigate("/calendar") },
        { id: "nav-closing", label: "Go to Monthly Closing", icon: <EventAvailableOutlinedIcon fontSize="small" />, action: () => navigate("/closing") },
        { id: "nav-profile", label: "Go to Profile", icon: <AccountCircleOutlinedIcon fontSize="small" />, action: () => navigate("/profile") },
    ], [navigate]);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        const navMatches = commands.filter(c => !q || c.label.toLowerCase().includes(q));

        const txMatches: Command[] = q.length >= 2
            ? transactions
                .filter(t =>
                    (t.name || "").toLowerCase().includes(q) ||
                    (t.description || "").toLowerCase().includes(q) ||
                    (t.category || "").toLowerCase().includes(q))
                .slice(0, 8)
                .map(t => ({
                    id: `tx-${t.id}`,
                    label: t.name,
                    hint: `${t.category} · ${t.paymentDate}`,
                    icon: <ReceiptLongOutlinedIcon fontSize="small" />,
                    action: () => navigate("/transactions"),
                }))
            : [];

        return [...navMatches, ...txMatches];
    }, [query, commands, transactions, navigate]);

    useEffect(() => setSelected(0), [query, open]);

    const close = useCallback(() => {
        setOpen(false);
        setQuery("");
    }, []);

    const run = useCallback((command: Command) => {
        close();
        command.action();
    }, [close]);

    const onKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "ArrowDown") {
            e.preventDefault();
            setSelected(s => Math.min(s + 1, filtered.length - 1));
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setSelected(s => Math.max(s - 1, 0));
        } else if (e.key === "Enter" && filtered[selected]) {
            run(filtered[selected]);
        }
    };

    return (
        <Dialog open={open} onClose={close} maxWidth="sm" fullWidth
                PaperProps={{ sx: { bgcolor: "var(--primary-color)", mt: 8 } }}>
            <DialogContent sx={{ p: 0 }}>
                <InputBase
                    autoFocus
                    fullWidth
                    placeholder="Search pages and transactions..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={onKeyDown}
                    startAdornment={<SearchIcon sx={{ color: "var(--text-color)", opacity: 0.6, mr: 1 }} />}
                    sx={{ color: "var(--text-color)", p: 2, borderBottom: "1px solid rgba(128,128,128,0.3)" }}
                />
                <List sx={{ maxHeight: 400, overflow: "auto" }}>
                    {filtered.length === 0 && (
                        <Typography sx={{ color: "var(--text-color)", opacity: 0.6, p: 2, fontSize: "0.9rem" }}>
                            No results
                        </Typography>
                    )}
                    {filtered.map((command, index) => (
                        <ListItemButton
                            key={command.id}
                            selected={index === selected}
                            onClick={() => run(command)}
                            onMouseEnter={() => setSelected(index)}
                            sx={{ color: "var(--text-color)" }}
                        >
                            <ListItemIcon sx={{ color: "var(--text-color)", minWidth: 36 }}>
                                {command.icon}
                            </ListItemIcon>
                            <ListItemText primary={command.label} secondary={command.hint}
                                          secondaryTypographyProps={{ sx: { color: "var(--text-color)", opacity: 0.6 } }} />
                        </ListItemButton>
                    ))}
                </List>
                <Typography sx={{ color: "var(--text-color)", opacity: 0.5, fontSize: "0.75rem", p: 1.5, borderTop: "1px solid rgba(128,128,128,0.3)" }}>
                    ↑↓ navigate · Enter select · Esc close
                </Typography>
            </DialogContent>
        </Dialog>
    );
};

export { CommandPalette };
