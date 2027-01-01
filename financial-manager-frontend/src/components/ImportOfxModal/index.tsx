import { useState, useEffect, useMemo } from "react";
import { Modal, Box, Typography, Button, Select, MenuItem, FormControl, InputLabel, Alert, TextField } from "@mui/material";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getCategories, Category } from "../../api/categoryApi";
import { getAccounts } from "../../api/accountApi";
import { getImportRules, createImportRule, deleteImportRule, ImportRule, RuleDirection } from "../../api/importRuleApi";
import { importTransactions } from "../../api/transactionApi";
import { getUserId } from "../../utils/auth";
import { parseOfx, decodeOfx, OfxTransaction } from "../../utils/ofx";
import { getErrorMessage } from "../../utils/errors";
import { categoryIdFor, countRuleMatches } from "../../utils/importRules";
import { FiTrash2 } from "react-icons/fi";

interface ImportOfxModalProps {
    open: boolean;
    onClose: () => void;
}

const MAX_ROWS = 1000;

const modalStyle = {
    position: "absolute" as const,
    top: "50%",
    left: "50%",
    transform: "translate(-50%, -50%)",
    width: { xs: "92%", sm: 520 },
    maxHeight: "90vh",
    overflowY: "auto" as const,
    bgcolor: "var(--primary-color)",
    border: "1px solid var(--text-color)",
    boxShadow: 24,
    p: 3,
};

const selectSx = {
    color: "var(--text-color)",
    "& .MuiOutlinedInput-notchedOutline": { borderColor: "var(--text-color)" },
    "& .MuiSvgIcon-root": { color: "var(--text-color)" },
};

const formatAmount = (n: number) => `${n < 0 ? "-" : "+"}$${Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const ImportOfxModal = ({ open, onClose }: ImportOfxModalProps) => {
    const queryClient = useQueryClient();
    const [rows, setRows] = useState<OfxTransaction[]>([]);
    const [fileName, setFileName] = useState("");
    const [debitCategory, setDebitCategory] = useState("");
    const [creditCategory, setCreditCategory] = useState("");
    const [accountId, setAccountId] = useState("");
    const [ruleMatchType, setRuleMatchType] = useState<"MEMO" | "TRNTYPE">("MEMO");
    const [rulePattern, setRulePattern] = useState("");
    const [ruleDirection, setRuleDirection] = useState<RuleDirection>("ANY");
    const [ruleScope, setRuleScope] = useState<"account" | "all">("account");
    const [ruleCategory, setRuleCategory] = useState("");
    const [message, setMessage] = useState<{ severity: "success" | "error"; text: string } | null>(null);

    const { data: categories = [] } = useQuery<Category[]>({
        queryKey: ["categories"],
        queryFn: () => getCategories(),
        enabled: open,
    });
    const { data: accounts = [] } = useQuery({
        queryKey: ["accounts", getUserId()],
        queryFn: () => getAccounts(getUserId()),
        enabled: open,
    });
    const { data: rules = [] } = useQuery<ImportRule[]>({
        queryKey: ["importRules", accountId],
        queryFn: () => getImportRules(accountId || undefined),
        enabled: open,
    });

    useEffect(() => {
        if (open) {
            setRows([]);
            setFileName("");
            setDebitCategory("");
            setCreditCategory("");
            setAccountId("");
            setMessage(null);
        }
    }, [open]);

    const debitCategories = useMemo(() => categories.filter((c) => c.type.toLowerCase() === "debit"), [categories]);
    const creditCategories = useMemo(() => categories.filter((c) => c.type.toLowerCase() === "credit"), [categories]);
    const debits = rows.filter((r) => r.amount < 0).length;
    const credits = rows.length - debits;
    const ruleMatches = countRuleMatches(rows, rules);
    const ready = rows.length > 0 && !!accountId && (debits === 0 || !!debitCategory) && (credits === 0 || !!creditCategory);

    const ruleMutation = useMutation({
        mutationFn: () => createImportRule({
            accountId: ruleScope === "account" ? accountId : null,
            matchType: ruleMatchType,
            pattern: rulePattern.trim(),
            direction: ruleDirection,
            categoryId: ruleCategory,
        }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["importRules"] });
            setRulePattern("");
            setRuleCategory("");
        },
        onError: (err: any) => setMessage({ severity: "error", text: getErrorMessage(err, "Failed to save the rule.") }),
    });

    const deleteRuleMutation = useMutation({
        mutationFn: deleteImportRule,
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ["importRules"] }),
        onError: (err: any) => setMessage({ severity: "error", text: getErrorMessage(err, "Failed to delete the rule.") }),
    });

    const mutation = useMutation({
        mutationFn: () => importTransactions({
            accountId,
            rows: rows.map((r) => ({
                name: r.name,
                description: r.description,
                amount: Math.abs(r.amount),
                paymentDate: r.date,
                categoryId: categoryIdFor(r, rules) ?? (r.amount < 0 ? debitCategory : creditCategory),
                externalId: r.fitId || null,
            })),
        }),
        onSuccess: (result) => {
            ["transactions", "currentBalance", "net-worth", "accounts", "budgetAlerts", "monthlyClosing", "importRules"]
                .forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
            setMessage({ severity: "success", text: `Imported ${result.imported} transactions, skipped ${result.skipped} duplicates.` });
            setRows([]);
        },
        onError: (err: any) => {
            setMessage({ severity: "error", text: getErrorMessage(err, "Failed to import transactions.") });
        },
    });

    const handleFile = async (file?: File) => {
        setMessage(null);
        if (!file) return;
        const parsed = parseOfx(decodeOfx(await file.arrayBuffer()));
        setFileName(file.name);
        if (parsed.length === 0) {
            setRows([]);
            setMessage({ severity: "error", text: "No transactions found in this OFX file." });
        } else if (parsed.length > MAX_ROWS) {
            setRows([]);
            setMessage({ severity: "error", text: `This file has ${parsed.length} transactions; the limit is ${MAX_ROWS} per import.` });
        } else {
            setRows(parsed);
        }
    };

    return (
        <Modal open={open} onClose={onClose}>
            <Box sx={modalStyle}>
                <Typography variant="h6" sx={{ marginBottom: 2, color: "var(--text-color)" }}>Import OFX statement</Typography>
                <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                    <Button variant="outlined" component="label" sx={{ color: "var(--text-color)", borderColor: "var(--text-color)" }}>
                        {fileName || "Choose .ofx file"}
                        <input hidden type="file" accept=".ofx,.OFX" onChange={(e) => { handleFile(e.target.files?.[0]); e.target.value = ""; }} />
                    </Button>

                    {rows.length > 0 && (
                        <>
                            <Typography sx={{ color: "var(--text-color)", fontSize: "0.9rem" }}>
                                {rows.length} transactions found ({debits} expenses, {credits} income).
                            </Typography>
                            <Box sx={{ maxHeight: 160, overflowY: "auto", fontSize: "0.85rem", color: "var(--text-color)" }}>
                                {rows.slice(0, 8).map((r, i) => (
                                    <Box key={`${r.fitId}-${i}`} sx={{ display: "flex", justifyContent: "space-between", gap: 1, padding: "2px 0" }}>
                                        <span>{r.date} · {r.name}</span>
                                        <span style={{ color: r.amount < 0 ? "#f44336" : "#4caf50", whiteSpace: "nowrap" }}>{formatAmount(r.amount)}</span>
                                    </Box>
                                ))}
                                {rows.length > 8 && <Box sx={{ opacity: 0.6, paddingTop: 0.5 }}>and {rows.length - 8} more...</Box>}
                            </Box>

                            {debits > 0 && (
                                <FormControl size="small" fullWidth>
                                    <InputLabel id="import-category-for-expenses" sx={{ color: "var(--text-color)" }}>Category for expenses</InputLabel>
                                    <Select labelId="import-category-for-expenses" value={debitCategory} label="Category for expenses" onChange={(e) => setDebitCategory(e.target.value)} sx={selectSx}>
                                        {debitCategories.map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
                                    </Select>
                                </FormControl>
                            )}
                            {credits > 0 && (
                                <FormControl size="small" fullWidth>
                                    <InputLabel id="import-category-for-income" sx={{ color: "var(--text-color)" }}>Category for income</InputLabel>
                                    <Select labelId="import-category-for-income" value={creditCategory} label="Category for income" onChange={(e) => setCreditCategory(e.target.value)} sx={selectSx}>
                                        {creditCategories.map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
                                    </Select>
                                </FormControl>
                            )}
                            {accounts.length === 0 && (
                                <Alert severity="info">Create an account in your profile first: the bank statement IDs are tracked per account to avoid duplicates.</Alert>
                            )}
                            <FormControl size="small" fullWidth>
                                <InputLabel id="import-account" sx={{ color: "var(--text-color)" }}>Account</InputLabel>
                                <Select labelId="import-account" value={accountId} label="Account" onChange={(e) => setAccountId(e.target.value)} sx={selectSx}>
                                    {accounts.map((a) => <MenuItem key={a.id} value={a.id}>{a.name}</MenuItem>)}
                                </Select>
                            </FormControl>

                            {ruleMatches > 0 && (
                                <Typography sx={{ color: "var(--text-color)", fontSize: "0.85rem", opacity: 0.8 }}>
                                    {ruleMatches} of {rows.length} transactions will use a saved category rule.
                                </Typography>
                            )}

                            <Box sx={{ border: "1px solid var(--text-color)", borderRadius: 1, p: 1.5 }}>
                                <Typography sx={{ color: "var(--text-color)", fontSize: "0.9rem", fontWeight: 600, mb: 1 }}>
                                    Category rules
                                </Typography>
                                {rules.length === 0 && (
                                    <Typography sx={{ color: "var(--text-color)", fontSize: "0.8rem", opacity: 0.7, mb: 1 }}>
                                        No saved rules{accountId ? " for this account" : ""}. Map a memo or transaction type to a category once and it applies to every future import.
                                    </Typography>
                                )}
                                {rules.map((rule) => (
                                    <Box key={rule.id} sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, py: 0.5 }}>
                                        <Typography sx={{ color: "var(--text-color)", fontSize: "0.85rem" }}>
                                            {rule.matchType === "TRNTYPE" ? `type = ${rule.pattern}` : `contains "${rule.pattern}"`} · {rule.direction.toLowerCase()} · {categories.find((c) => c.id === rule.categoryId)?.name ?? "category"}
                                            {rule.accountId ? "" : " · all accounts"}
                                        </Typography>
                                        <Button size="small" color="error" onClick={() => deleteRuleMutation.mutate(rule.id)} sx={{ minWidth: 0, p: 0.5 }}>
                                            <FiTrash2 />
                                        </Button>
                                    </Box>
                                ))}
                                <Box sx={{ display: "flex", flexDirection: "column", gap: 1, mt: 1 }}>
                                    <Box sx={{ display: "flex", gap: 1 }}>
                                        <FormControl size="small" sx={{ minWidth: 110 }}>
                                            <Select value={ruleMatchType} onChange={(e) => setRuleMatchType(e.target.value as "MEMO" | "TRNTYPE")} sx={selectSx} inputProps={{ "aria-label": "Rule match type" }}>
                                                <MenuItem value="MEMO">Memo contains</MenuItem>
                                                <MenuItem value="TRNTYPE">Type equals</MenuItem>
                                            </Select>
                                        </FormControl>
                                        <FormControl size="small" sx={{ minWidth: 100 }}>
                                            <Select value={ruleDirection} onChange={(e) => setRuleDirection(e.target.value as RuleDirection)} sx={selectSx} inputProps={{ "aria-label": "Rule direction" }}>
                                                <MenuItem value="ANY">Any</MenuItem>
                                                <MenuItem value="DEBIT">Expenses</MenuItem>
                                                <MenuItem value="CREDIT">Income</MenuItem>
                                            </Select>
                                        </FormControl>
                                        {accountId && (
                                            <FormControl size="small" sx={{ minWidth: 110 }}>
                                                <Select value={ruleScope} onChange={(e) => setRuleScope(e.target.value as "account" | "all")} sx={selectSx} inputProps={{ "aria-label": "Rule scope" }}>
                                                    <MenuItem value="account">This account</MenuItem>
                                                    <MenuItem value="all">All accounts</MenuItem>
                                                </Select>
                                            </FormControl>
                                        )}
                                    </Box>
                                    <TextField size="small" label={ruleMatchType === "TRNTYPE" ? "Type (e.g. DEBIT)" : "Text in memo or name"} value={rulePattern}
                                        onChange={(e) => setRulePattern(e.target.value)} sx={{ input: { color: "var(--text-color)" }, label: { color: "var(--text-color)" } }} />
                                    <Box sx={{ display: "flex", gap: 1 }}>
                                        <FormControl size="small" fullWidth>
                                            <InputLabel id="import-rule-category" sx={{ color: "var(--text-color)" }}>Category</InputLabel>
                                            <Select labelId="import-rule-category" value={ruleCategory} label="Category" onChange={(e) => setRuleCategory(e.target.value)} sx={selectSx}>
                                                {categories.map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
                                            </Select>
                                        </FormControl>
                                        <Button variant="outlined" disabled={!rulePattern.trim() || !ruleCategory || ruleMutation.isPending}
                                            onClick={() => ruleMutation.mutate()} sx={{ color: "var(--text-color)", borderColor: "var(--text-color)", whiteSpace: "nowrap" }}>
                                            Add rule
                                        </Button>
                                    </Box>
                                </Box>
                            </Box>
                        </>
                    )}

                    {message && <Alert severity={message.severity}>{message.text}</Alert>}

                    <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1 }}>
                        <Button onClick={onClose} sx={{ color: "var(--text-color)" }}>Close</Button>
                        <Button variant="contained" disabled={!ready || mutation.isPending} onClick={() => mutation.mutate()}>
                            {mutation.isPending ? "Importing..." : "Import"}
                        </Button>
                    </Box>
                </Box>
            </Box>
        </Modal>
    );
};

export { ImportOfxModal };
