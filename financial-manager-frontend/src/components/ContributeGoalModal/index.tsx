import { useState, useEffect } from "react";
import { Modal, Box, Typography, TextField, Button, Alert } from "@mui/material";
import { formatAmountInput, parseAmountInput } from "../../utils/formatAmount";
import { getErrorMessage } from "../../utils/errors";
import { Goal } from "../../api/goalApi";

interface ContributeGoalModalProps {
    open: boolean;
    goal: Goal | null;
    onClose: () => void;
    onSubmit: (goalId: string, amount: number, description: string) => Promise<void>;
}

const modalStyle = {
    position: "absolute" as const,
    top: "50%",
    left: "50%",
    transform: "translate(-50%, -50%)",
    width: { xs: "90%", sm: 450 },
    bgcolor: "var(--primary-color)",
    border: "1px solid var(--text-color)",
    boxShadow: 24,
    p: 4,
};

const ContributeGoalModal = ({ open, goal, onClose, onSubmit }: ContributeGoalModalProps) => {
    const [amount, setAmount] = useState("");
    const [description, setDescription] = useState("");
    const [message, setMessage] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (open) {
            setAmount("");
            setDescription("");
            setMessage("");
        }
    }, [open]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!goal) return;
        setIsSubmitting(true);
        setMessage("");
        try {
            await onSubmit(goal.id, parseAmountInput(amount), description);
            setMessage("Contribution recorded!");
            setTimeout(() => onClose(), 1000);
        } catch (err: any) {
            setMessage(`Error: ${getErrorMessage(err, "Failed to contribute")}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Modal open={open} onClose={onClose}>
            <Box sx={modalStyle}>
                <Typography variant="h6" sx={{ marginBottom: 1, color: "var(--text-color)" }}>
                    Contribute to {goal?.name}
                </Typography>
                {goal && (
                    <Typography sx={{ color: "var(--text-color)", opacity: 0.7, fontSize: "0.85rem", marginBottom: 2 }}>
                        Saved: {goal.savedAmount} / Target: {goal.targetAmount}
                    </Typography>
                )}
                <form onSubmit={handleSubmit}>
                    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                        <TextField
                            label="Amount"
                            value={amount}
                            onChange={(e) => setAmount(formatAmountInput(e.target.value, amount))}
                            required
                            size="small"
                            inputMode="decimal"
                            sx={{ input: { color: "var(--text-color)" }, label: { color: "var(--text-color)" } }}
                        />
                        <TextField
                            label="Description (optional)"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            size="small"
                            sx={{ input: { color: "var(--text-color)" }, label: { color: "var(--text-color)" } }}
                        />
                        <Box sx={{ display: "flex", gap: 2, marginTop: 1 }}>
                            <Button type="submit" variant="contained" disabled={isSubmitting} sx={{ flex: 1 }}>
                                {isSubmitting ? "Saving..." : "Contribute"}
                            </Button>
                            <Button variant="outlined" onClick={onClose} sx={{ flex: 1, color: "var(--text-color)", borderColor: "var(--text-color)" }}>
                                Cancel
                            </Button>
                        </Box>
                    </Box>
                </form>
                {message && (
                    <Alert severity={message.startsWith("Error") ? "error" : "success"} sx={{ marginTop: 2 }}>
                        {message}
                    </Alert>
                )}
            </Box>
        </Modal>
    );
};

export { ContributeGoalModal };
