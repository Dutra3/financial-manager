import { BrowserRouter } from "react-router-dom";
import { AppRoutes } from "./app.routes";
import { CommandPalette } from "../components/CommandPalette";

const Routes = () => {
    return (
        <BrowserRouter>
            <AppRoutes />
            <CommandPalette />
        </BrowserRouter>
    )
};

export { Routes };