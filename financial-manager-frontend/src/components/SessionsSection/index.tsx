import { Box, Typography, Button, IconButton, Tooltip, Alert } from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getSessions, revokeSession, revokeAllSessions, Session } from "../../api/authApi";
import { getErrorMessage } from "../../utils/errors";
import { useState } from "react";

const formatDate = (iso: string) =>
    new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });

const SessionsSection = () => {
    const queryClient = useQueryClient();
    const [error, setError] = useState("");

    const { data: sessions = [], isLoading } = useQuery<Session[]>({
        queryKey: ["sessions"],
        queryFn: getSessions,
        retry: false,
    });

    const invalidate = () => queryClient.invalidateQueries({ queryKey: ["sessions"] });

    const revokeMutation = useMutation({
        mutationFn: revokeSession,
        onSuccess: invalidate,
        onError: (err: any) => setError(getErrorMessage(err, "Failed to revoke session")),
    });

    const revokeAllMutation = useMutation({
        mutationFn: revokeAllSessions,
        onSuccess: () => {
            invalidate();
            queryClient.clear();
            window.location.href = "/login";
        },
        onError: (err: any) => setError(getErrorMessage(err, "Failed to revoke sessions")),
    });

    if (isLoading || sessions.length === 0) {
        return null;
    }

    return (
        <div className="profile-section">
            <h2>Sessions</h2>
            {error && <Alert severity="error" sx={{ marginBottom: 1 }}>{error}</Alert>}
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                {sessions.map((session) => (
                    <Box key={session.id}
                         sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <Box>
                            <Typography sx={{ color: "var(--text-color)", fontSize: "0.9rem" }}>
                                {session.current ? "This device" : "Other session"}
                                {session.current && " • "}
                                <span style={{ opacity: 0.7 }}>Created {formatDate(session.createdAt)}</span>
                            </Typography>
                            <Typography sx={{ color: "var(--text-color)", fontSize: "0.8rem", opacity: 0.6 }}>
                                Expires {formatDate(session.expiresAt)}
                            </Typography>
                        </Box>
                        {!session.current && (
                            <Tooltip title="Revoke session">
                                <IconButton size="small" onClick={() => revokeMutation.mutate(session.id)}>
                                    <DeleteOutlineIcon sx={{ color: "var(--text-color)" }} />
                                </IconButton>
                            </Tooltip>
                        )}
                    </Box>
                ))}
            </Box>
            {sessions.length > 1 && (
                <Button
                    variant="outlined"
                    color="error"
                    size="small"
                    sx={{ marginTop: 2 }}
                    onClick={() => revokeAllMutation.mutate()}
                    disabled={revokeAllMutation.isPending}
                >
                    Sign out all devices
                </Button>
            )}
        </div>
    );
};

export { SessionsSection };
