import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Box, TextField, Button, Alert, CircularProgress } from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createProfile, getMyProfile } from "../../api/profileApi";
import { formatAmountInput, parseAmountInput } from "../../utils/formatAmount";
import { getErrorMessage } from "../../utils/errors";
import { getStoredTheme } from "../../utils/theme";
import "./ProfileSetup.css";

const fieldSx = { input: { color: "var(--text-color)" }, label: { color: "var(--text-color)" } };

const ProfileSetup = () => {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [name, setName] = useState("");
    const [profession, setProfession] = useState("");
    const [salary, setSalary] = useState("");
    const [payDay, setPayDay] = useState("");
    const [initialBalance, setInitialBalance] = useState("");
    const [financialGoal, setFinancialGoal] = useState("");
    const [error, setError] = useState("");

    const { data: existing, isLoading } = useQuery({
        queryKey: ["profile", "me"],
        queryFn: getMyProfile,
        retry: false,
    });

    const mutation = useMutation({
        mutationFn: () => createProfile({
            id: "",
            name: name.trim(),
            profession: profession.trim(),
            salary: parseAmountInput(salary),
            payDay: parseInt(payDay, 10) || 1,
            initialBalance: parseAmountInput(initialBalance),
            financialGoal: parseAmountInput(financialGoal),
            currency: "BRL",
            theme: getStoredTheme(),
        }),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["profile", "me"] });
            navigate("/", { replace: true });
        },
        onError: (err: any) => setError(getErrorMessage(err, "Failed to create profile")),
    });

    if (isLoading) return <Box sx={{ display: "flex", justifyContent: "center", padding: 8 }}><CircularProgress /></Box>;
    if (existing) return <Navigate to="/" replace />;

    const handlePayDay = (value: string) => {
        const digits = value.replace(/[^0-9]/g, "").slice(0, 2);
        setPayDay(Number(digits) > 31 ? "31" : digits);
    };

    return (
        <main className="profile-setup-container">
            <form
                className="profile-setup-card"
                onSubmit={(e) => { e.preventDefault(); setError(""); mutation.mutate(); }}
            >
                <h1>Complete your profile</h1>
                <p>We need a few details to personalize your balance, goals and calendar.</p>
                <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                    <TextField label="Full name" value={name} onChange={(e) => setName(e.target.value)} required size="small" sx={fieldSx} />
                    <TextField label="Profession" value={profession} onChange={(e) => setProfession(e.target.value)} required size="small" sx={fieldSx} />
                    <TextField label="Net salary" value={salary} onChange={(e) => setSalary(formatAmountInput(e.target.value, salary))} required size="small" inputMode="decimal" placeholder="0.00" sx={fieldSx} />
                    <TextField label="Payday (1-31, optional)" value={payDay} onChange={(e) => handlePayDay(e.target.value)} size="small" inputMode="numeric" sx={fieldSx} />
                    <TextField label="Initial balance" value={initialBalance} onChange={(e) => setInitialBalance(formatAmountInput(e.target.value, initialBalance))} required size="small" inputMode="decimal" placeholder="0.00" sx={fieldSx} />
                    <TextField label="Financial goal" value={financialGoal} onChange={(e) => setFinancialGoal(formatAmountInput(e.target.value, financialGoal))} required size="small" inputMode="decimal" placeholder="0.00" sx={fieldSx} />
                    {error && <Alert severity="error">{error}</Alert>}
                    <Button type="submit" variant="contained" disabled={mutation.isPending}>
                        {mutation.isPending ? "Saving..." : "Continue"}
                    </Button>
                </Box>
            </form>
        </main>
    );
};

export { ProfileSetup };
