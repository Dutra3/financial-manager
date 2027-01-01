import { useState, useMemo } from "react";
import { Header } from "../../components/Header";
import { SideBar } from "../../components/SideBar";
import { getTransactions } from "../../api/transactionApi";
import { getMyProfile } from "../../api/profileApi";
import { useQuery } from "@tanstack/react-query";
import { Box, Typography, CircularProgress, IconButton } from "@mui/material";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import "./Calendar.css";
import { getUserId } from "../../utils/auth";
import { buildMonthGrid, paydayIso, toIsoDate } from "../../utils/calendar";
import { parseLocalDate } from "../../utils/date";

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

const formatCurrency = (value: number) => `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const formatCompact = (value: number) => `$${value.toLocaleString("en-US", { notation: "compact", maximumFractionDigits: 1 })}`;

const Calendar = () => {
    const today = new Date();
    const todayIso = toIsoDate(today);
    const [cursor, setCursor] = useState({ month: today.getMonth() + 1, year: today.getFullYear() });
    const [selected, setSelected] = useState<string | null>(todayIso);

    const { data: transactions = [], isLoading, error } = useQuery({
        queryKey: ["transactions", getUserId()],
        queryFn: ({ signal }) => getTransactions(getUserId(), signal),
    });

    const { data: profile } = useQuery({
        queryKey: ["profile", "me"],
        queryFn: getMyProfile,
        retry: false,
        staleTime: 5 * 60 * 1000,
    });

    const grid = useMemo(() => buildMonthGrid(cursor.year, cursor.month, transactions), [cursor, transactions]);
    const payday = profile?.payDay ? paydayIso(cursor.year, cursor.month, profile.payDay) : null;

    const monthDays = grid.filter((d) => d.inMonth);
    const income = monthDays.reduce((sum, d) => sum + d.income, 0);
    const expenses = monthDays.reduce((sum, d) => sum + d.expenses, 0);
    const upcoming = monthDays.filter((d) => d.iso > todayIso);
    const upcomingExpenses = upcoming.reduce((sum, d) => sum + d.expenses, 0);
    const upcomingIncome = upcoming.reduce((sum, d) => sum + d.income, 0);

    const shift = (delta: number) => {
        const d = new Date(cursor.year, cursor.month - 1 + delta, 1);
        setCursor({ month: d.getMonth() + 1, year: d.getFullYear() });
        setSelected(null);
    };

    const label = new Date(cursor.year, cursor.month - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
    const selectedDay = grid.find((d) => d.iso === selected);

    return (
        <main className="calendar-container">
            <SideBar page="calendar"/>
            <div className="calendar-content">
                <Header
                    kicker="AGENDA"
                    title="Calendário financeiro"
                    subtitle="Veja o que entrou, o que saiu e o que ainda está agendado em cada dia do mês."
                    actions={
                        <div className="calendar-month-nav">
                            <IconButton onClick={() => shift(-1)} aria-label="Previous month" sx={{ color: "var(--text-color)" }}><FiChevronLeft /></IconButton>
                            <span className="calendar-month-label">{label}</span>
                            <IconButton onClick={() => shift(1)} aria-label="Next month" sx={{ color: "var(--text-color)" }}><FiChevronRight /></IconButton>
                        </div>
                    }
                />

                {isLoading ? (
                    <Box sx={{ display: "flex", justifyContent: "center", padding: 4 }}>
                        <CircularProgress />
                    </Box>
                ) : error ? (
                    <Typography color="error">Failed to load transactions.</Typography>
                ) : (
                    <>
                        <div className="calendar-summary">
                            <span>Income<strong style={{ color: "#4caf50" }}>{formatCurrency(income)}</strong></span>
                            <span>Expenses<strong style={{ color: "#f44336" }}>{formatCurrency(expenses)}</strong></span>
                            <span>
                                Still scheduled
                                <strong>
                                    <span style={{ color: "#f44336" }}>-{formatCurrency(upcomingExpenses)}</span>
                                    {" / "}
                                    <span style={{ color: "#4caf50" }}>+{formatCurrency(upcomingIncome)}</span>
                                </strong>
                            </span>
                        </div>

                        <div className="calendar-grid">
                            {WEEKDAYS.map((w) => <div key={w} className="calendar-weekday">{w}</div>)}
                            {grid.map((d) => (
                                <button
                                    type="button"
                                    key={d.iso}
                                    aria-label={d.iso}
                                    className={[
                                        "calendar-cell",
                                        d.inMonth ? "" : "outside",
                                        d.iso === todayIso ? "today" : "",
                                        d.iso > todayIso && d.items.length > 0 ? "upcoming" : "",
                                        d.iso === selected ? "selected" : "",
                                    ].join(" ").trim()}
                                    onClick={() => setSelected(d.iso)}
                                >
                                    <span className="calendar-day">{d.day}</span>
                                    {d.iso === payday && <span className="calendar-payday">Payday</span>}
                                    {d.income > 0 && <span className="calendar-amount income">+{formatCompact(d.income)}</span>}
                                    {d.expenses > 0 && <span className="calendar-amount expense">-{formatCompact(d.expenses)}</span>}
                                </button>
                            ))}
                        </div>

                        {selectedDay && (
                            <div className="calendar-day-list">
                                <Typography variant="h6" sx={{ color: "var(--text-color)", marginBottom: 1 }}>
                                    {parseLocalDate(selectedDay.iso).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}
                                    {selectedDay.iso === payday && " · Payday"}
                                    {selectedDay.iso > todayIso && selectedDay.items.length > 0 && " · Scheduled"}
                                </Typography>
                                {selectedDay.items.length === 0 ? (
                                    <Typography sx={{ color: "var(--text-color)", opacity: 0.7 }}>No transactions on this day.</Typography>
                                ) : selectedDay.items.map((t) => (
                                    <div key={t.id} className="calendar-day-item">
                                        <span>{t.name} <span style={{ opacity: 0.6 }}>· {t.category}</span></span>
                                        <strong style={{ color: t.type === "CREDIT" ? "#4caf50" : "#f44336", whiteSpace: "nowrap" }}>
                                            {t.type === "CREDIT" ? "+" : "-"}{formatCurrency(t.amount)}
                                        </strong>
                                    </div>
                                ))}
                            </div>
                        )}
                    </>
                )}
            </div>
        </main>
    );
};

export { Calendar };
