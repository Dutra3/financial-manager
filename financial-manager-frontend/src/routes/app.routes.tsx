import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { PrivateRoute } from "./PrivateRoute";

const Home = lazy(() => import("../pages/Home").then((m) => ({ default: m.Home })));
const Profile = lazy(() => import("../pages/Profile").then((m) => ({ default: m.Profile })));
const Transactions = lazy(() => import("../pages/Transactions").then((m) => ({ default: m.Transactions })));
const Wallet = lazy(() => import("../pages/Wallet").then((m) => ({ default: m.Wallet })));
const Goals = lazy(() => import("../pages/Goals").then((m) => ({ default: m.Goals })));
const Budgets = lazy(() => import("../pages/Budgets").then((m) => ({ default: m.Budgets })));
const Closing = lazy(() => import("../pages/Closing").then((m) => ({ default: m.Closing })));
const Calendar = lazy(() => import("../pages/Calendar").then((m) => ({ default: m.Calendar })));
const ProfileSetup = lazy(() => import("../pages/ProfileSetup").then((m) => ({ default: m.ProfileSetup })));
const Login = lazy(() => import("../pages/Login").then((m) => ({ default: m.Login })));
const ForgotPassword = lazy(() => import("../pages/ForgotPassword").then((m) => ({ default: m.ForgotPassword })));
const CreateAccount = lazy(() => import("../pages/CreateAccount").then((m) => ({ default: m.CreateAccount })));

const PageFallback = () => (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh" }}>
        Loading...
    </div>
);

const AppRoutes = () => {
    return (
        <Suspense fallback={<PageFallback />}>
            <Routes>
                <Route path="/login" element={<Login />}/>
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/create-account" element={<CreateAccount />} />
                <Route path="/" element={
                    <PrivateRoute>
                        <Home />
                    </PrivateRoute>}
                />
                <Route path="/profile" element={
                    <PrivateRoute>
                        <Profile />
                    </PrivateRoute>}
                />
                <Route path="/transactions" element={
                    <PrivateRoute>
                        <Transactions />
                    </PrivateRoute>}
                />
                <Route path="/wallet" element={
                    <PrivateRoute>
                        <Wallet />
                    </PrivateRoute>}
                />
                <Route path="/goals" element={
                    <PrivateRoute>
                        <Goals />
                    </PrivateRoute>}
                />
                <Route path="/budgets" element={
                    <PrivateRoute>
                        <Budgets />
                    </PrivateRoute>}
                />
                <Route path="/setup-profile" element={
                    <PrivateRoute requireProfile={false}>
                        <ProfileSetup />
                    </PrivateRoute>}
                />
                <Route path="/calendar" element={
                    <PrivateRoute>
                        <Calendar />
                    </PrivateRoute>}
                />
                <Route path="/closing" element={
                    <PrivateRoute>
                        <Closing />
                    </PrivateRoute>}
                />
            </Routes>
        </Suspense>
    )
};

export { AppRoutes };
