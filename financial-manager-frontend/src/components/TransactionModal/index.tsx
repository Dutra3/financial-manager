import { useState, useEffect } from "react";
import { Modal, Box, Typography, TextField, Button, Select, MenuItem, FormControl, InputLabel, Alert } from "@mui/material";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { format, parseISO } from "date-fns";
import { createTransaction, createRecurringTransactions, updateTransaction, updateRecurringGroup, TransactionResponse } from "../../api/transactionApi";
import { getCategories, Category } from "../../api/categoryApi";
import { getAccounts, Account } from "../../api/accountApi";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { formatAmountInput, parseAmountInput } from "../../utils/formatAmount";
import { getUserId } from "../../utils/auth";
import { getErrorMessage } from "../../utils/errors";

interface TransactionModalProps {
    open: boolean;
    onClose: () => void;
    transaction?: TransactionResponse | null;
}

const modalStyle = {
    position: "absolute" as const,
    top: "50%",
    left: "50%",
    transform: "translate(-50%, -50%)",
    width: { xs: "90%", sm: 500 },
    bgcolor: "var(--primary-color)",
    border: "1px solid var(--text-color)",
    boxShadow: 24,
    p: 4,
    maxHeight: "90vh",
    overflow: "auto",
};

const TransactionModal = ({ open, onClose, transaction }: TransactionModalProps) => {
    const queryClient = useQueryClient();
    const isEdit = !!transaction;

    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [amount, setAmount] = useState("");
    const [paymentDate, setPaymentDate] = useState<Date | null>(null);
    const [categoryId, setCategoryId] = useState("");
    const [accountId, setAccountId] = useState("");
    const [recurring, setRecurring] = useState(false);
    const [applyToSeries, setApplyToSeries] = useState(false);
    const [occurrences, setOccurrences] = useState("2");
    const [frequency, setFrequency] = useState("MONTHLY");
    const [message, setMessage] = useState("");

    const { data: categories = [], isLoading: categoriesLoading } = useQuery({
        queryKey: ["categories"],
        queryFn: () => getCategories() as Promise<Category[]>,
    });

    const { data: accounts = [] } = useQuery({
        queryKey: ["accounts", getUserId()],
        queryFn: () => getAccounts(getUserId()) as Promise<Account[]>,
    });

    useEffect(() => {
        if (open && transaction) {
            setApplyToSeries(false);
            setName(transaction.name);
            setDescription(transaction.description);
            setAmount(transaction.amount.toFixed(2));
            setPaymentDate(parseISO(transaction.paymentDate));
            const matched = categories.find((c) => c.name === transaction.category);
            setCategoryId(matched?.id || "");
            setAccountId((transaction as any).accountId || "");
        } else if (open) {
            setName("");
            setDescription("");
            setAmount("");
            setPaymentDate(null);
            setCategoryId("");
            setAccountId("");
            setRecurring(false);
            setApplyToSeries(false);
            setOccurrences("2");
            setFrequency("MONTHLY");
        }
        setMessage("");
    }, [open, transaction, categories]);

    const mutation = useMutation({
        mutationFn: () => {
            const payload = {
                id: isEdit ? transaction!.id : "",
                name,
                description,
                amount: parseAmountInput(amount),
                paymentDate: paymentDate ? format(paymentDate, "yyyy-MM-dd") : "",
                categoryId,
                userId: getUserId(),
                accountId: accountId || null,
            };
            if (!isEdit && recurring) {
                return createRecurringTransactions({
                    name,
                    description,
                    amount: parseAmountInput(amount),
                    firstPaymentDate: paymentDate ? format(paymentDate, "yyyy-MM-dd") : "",
                    categoryId,
                    accountId: accountId || null,
                    occurrences: parseInt(occurrences) || 2,
                    frequency,
                });
            }
            if (isEdit && applyToSeries && transaction!.recurringGroupId) {
                return updateRecurringGroup(transaction!.recurringGroupId, {
                    name,
                    description,
                    amount: parseAmountInput(amount),
                    categoryId,
                    accountId: accountId || null,
                    fromDate: transaction!.paymentDate,
                });
            }
            return isEdit
                ? updateTransaction(transaction!.id, payload)
                : createTransaction(payload);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["transactions", getUserId()] });
            setMessage(applyToSeries ? "Recurring series updated successfully!" : (isEdit ? "Transaction updated successfully!" : "Transaction created successfully!"));
            setTimeout(() => onClose(), 1000);
        },
        onError: (err: any) => {
            const action = isEdit ? "update" : "create";
            setMessage(`Error: ${getErrorMessage(err, "Failed to " + action + " transaction")}`);
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        mutation.mutate();
    };

    return (
        <Modal open={open} onClose={onClose}>
            <Box sx={modalStyle}>
                <Typography variant="h6" sx={{ marginBottom: 2, color: "var(--text-color)" }}>
                    {isEdit ? "Edit Transaction" : "Create Transaction"}
                </Typography>
                <form onSubmit={handleSubmit}>
                    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                        <TextField
                            label="Name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                            size="small"
                            sx={{ input: { color: "var(--text-color)" }, label: { color: "var(--text-color)" } }}
                        />
                        <TextField
                            label="Notes"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            size="small"
                            multiline
                            rows={2}
                            sx={{ input: { color: "var(--text-color)" }, label: { color: "var(--text-color)" } }}
                        />
                        <Box sx={{ display: "flex", gap: 2 }}>
                            <TextField
                                label="Amount"
                                value={amount}
                                onChange={(e) => setAmount(formatAmountInput(e.target.value, amount))}
                                required
                                size="small"
                                placeholder="0.00"
                                inputMode="decimal"
                                sx={{ flex: 1, input: { color: "var(--text-color)" }, label: { color: "var(--text-color)" } }}
                            />
                            <DatePicker
                                label="Payment Date"
                                value={paymentDate}
                                onChange={(date) => setPaymentDate(date)}
                                minDate={new Date(1900, 0, 1)}
                                maxDate={new Date(2100, 11, 31)}
                                shouldDisableDate={(date) => {
                                    const min = new Date(1900, 0, 1);
                                    const max = new Date(2100, 11, 31);
                                    return date < min || date > max;
                                }}
                                slotProps={{
                                    textField: {
                                        size: "small",
                                        required: true,
                                        onBlur: (e) => {
                                            const raw = e.target.value;
                                            if (!raw) return;
                                            const d = new Date(raw);
                                            if (isNaN(d.getTime())) return;
                                            const min = new Date(1900, 0, 1);
                                            const max = new Date(2100, 11, 31);
                                            if (d < min) setPaymentDate(min);
                                            else if (d > max) setPaymentDate(max);
                                        },
                                        sx: {
                                            flex: 1,
                                            "& .MuiInputBase-root": { color: "var(--text-color)" },
                                            "& .MuiOutlinedInput-notchedOutline": { borderColor: "var(--text-color)" },
                                            "& .MuiSvgIcon-root": { color: "var(--text-color)" },
                                            label: { color: "var(--text-color)" },
                                        },
                                    },
                                }}
                            />
                        </Box>
                        <FormControl size="small" fullWidth>
                            <InputLabel id="tx-category" sx={{ color: "var(--text-color)" }}>Category</InputLabel>
                            <Select labelId="tx-category"
                                value={categoryId}
                                onChange={(e) => setCategoryId(e.target.value)}
                                label="Category"
                                required
                                disabled={categoriesLoading}
                                sx={{
                                    color: "var(--text-color)",
                                    "& .MuiOutlinedInput-notchedOutline": { borderColor: "var(--text-color)" },
                                    "& .MuiSvgIcon-root": { color: "var(--text-color)" },
                                }}
                            >
                                {categories.map((cat) => (
                                    <MenuItem key={cat.id} value={cat.id}>
                                        {cat.name} ({cat.type})
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                        {accounts.length > 0 && (
                            <FormControl size="small" fullWidth>
                                <InputLabel id="tx-account" sx={{ color: "var(--text-color)" }}>Account</InputLabel>
                                <Select labelId="tx-account"
                                    value={accountId}
                                    onChange={(e) => setAccountId(e.target.value)}
                                    label="Account"
                                    sx={{
                                        color: "var(--text-color)",
                                        "& .MuiOutlinedInput-notchedOutline": { borderColor: "var(--text-color)" },
                                        "& .MuiSvgIcon-root": { color: "var(--text-color)" },
                                    }}
                                >
                                    <MenuItem value=""><em>None</em></MenuItem>
                                    {accounts.map((acc) => (
                                        <MenuItem key={acc.id} value={acc.id}>
                                            {acc.name} ({acc.type})
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        )}
                        {isEdit && transaction?.recurringGroupId && (
                            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                <input
                                    type="checkbox"
                                    id="applyToSeries"
                                    checked={applyToSeries}
                                    onChange={(e) => setApplyToSeries(e.target.checked)}
                                />
                                <label htmlFor="applyToSeries" style={{ color: "var(--text-color)", fontSize: "0.9rem" }}>
                                    Apply changes to this and future occurrences
                                </label>
                            </Box>
                        )}
                        {!isEdit && (
                            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                <input
                                    type="checkbox"
                                    id="recurring"
                                    checked={recurring}
                                    onChange={(e) => setRecurring(e.target.checked)}
                                />
                                <label htmlFor="recurring" style={{ color: "var(--text-color)", fontSize: "0.9rem" }}>
                                    Repeat transaction
                                </label>
                            </Box>
                        )}
                        {!isEdit && recurring && (
                            <Box sx={{ display: "flex", gap: 2 }}>
                                <TextField
                                    label="Occurrences"
                                    value={occurrences}
                                    onChange={(e) => setOccurrences(e.target.value.replace(/[^0-9]/g, "").slice(0, 3))}
                                    required
                                    size="small"
                                    inputMode="numeric"
                                    sx={{ flex: 1, input: { color: "var(--text-color)" }, label: { color: "var(--text-color)" } }}
                                />
                                <FormControl size="small" sx={{ flex: 1 }}>
                                    <InputLabel id="tx-frequency" sx={{ color: "var(--text-color)" }}>Frequency</InputLabel>
                                    <Select labelId="tx-frequency"
                                        value={frequency}
                                        label="Frequency"
                                        onChange={(e) => setFrequency(e.target.value)}
                                        sx={{
                                            color: "var(--text-color)",
                                            "& .MuiOutlinedInput-notchedOutline": { borderColor: "var(--text-color)" },
                                            "& .MuiSvgIcon-root": { color: "var(--text-color)" },
                                        }}
                                    >
                                        <MenuItem value="WEEKLY">Weekly</MenuItem>
                                        <MenuItem value="MONTHLY">Monthly</MenuItem>
                                        <MenuItem value="YEARLY">Yearly</MenuItem>
                                    </Select>
                                </FormControl>
                            </Box>
                        )}
                        <Box sx={{ display: "flex", gap: 2, marginTop: 1 }}>
                            <Button type="submit" variant="contained" disabled={mutation.isPending || !paymentDate} sx={{ flex: 1 }}>
                                {mutation.isPending ? "Saving..." : isEdit ? "Save Changes" : "Create"}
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

export { TransactionModal };
