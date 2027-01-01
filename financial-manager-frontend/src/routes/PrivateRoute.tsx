import React from "react";
import { Navigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getMyProfile } from "../api/profileApi";

interface PrivateRouteProps {
    children: React.ReactNode;
    // Pages that need a profile redirect to setup when the user has none yet.
    requireProfile?: boolean;
}

const PrivateRoute: React.FC<PrivateRouteProps> = ({ children, requireProfile = true }) => {
    const isAuthenticated = !!localStorage.getItem("userId");

    const { isLoading, error } = useQuery({
        queryKey: ["profile", "me"],
        queryFn: getMyProfile,
        retry: false,
        staleTime: 5 * 60 * 1000,
        enabled: isAuthenticated && requireProfile,
    });

    if (!isAuthenticated) return <Navigate to="/login" replace />;
    if (!requireProfile) return <>{children}</>;
    if (isLoading) return <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh" }}>Loading...</div>;
    if ((error as any)?.response?.status === 404) return <Navigate to="/setup-profile" replace />;

    return <>{children}</>;
};

export { PrivateRoute };
