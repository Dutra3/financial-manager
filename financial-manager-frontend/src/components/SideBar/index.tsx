import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Tooltip, Badge, Menu, MenuItem, ListItemIcon, ListItemText } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import PaidOutlinedIcon from '@mui/icons-material/PaidOutlined';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';
import AccountBalanceOutlinedIcon from '@mui/icons-material/AccountBalanceOutlined';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import EventAvailableOutlinedIcon from '@mui/icons-material/EventAvailableOutlined';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import { getBudgetAlerts, BudgetAlert } from '../../api/budgetApi';
import { getUserId } from '../../utils/auth';
import "./SideBar.css";

interface SideBarProps {
    page: string;
}

const NAV_ITEMS = [
    { to: "/", key: "dashboard", label: "Dashboard", icon: <HomeOutlinedIcon /> },
    { to: "/transactions", key: "transactions", label: "Transactions", icon: <PaidOutlinedIcon /> },
    { to: "/wallet", key: "wallet", label: "Wallet", icon: <AccountBalanceWalletOutlinedIcon /> },
    { to: "/goals", key: "goals", label: "Goals", icon: <FlagOutlinedIcon /> },
    { to: "/budgets", key: "budgets", label: "Budgets", icon: <AccountBalanceOutlinedIcon /> },
    { to: "/calendar", key: "calendar", label: "Calendar", icon: <CalendarMonthOutlinedIcon /> },
    { to: "/closing", key: "closing", label: "Monthly Closing", icon: <EventAvailableOutlinedIcon /> },
    { to: "/profile", key: "profile", label: "Profile", icon: <AccountCircleOutlinedIcon /> },
];

// On mobile, only the most-used destinations get a slot in the bottom bar.
// The rest live behind "More" so the bar stays thumb-friendly.
const MOBILE_NAV_KEYS = ["dashboard", "transactions", "wallet"];
const MOBILE_MORE_ITEMS = NAV_ITEMS.filter((item) => !MOBILE_NAV_KEYS.includes(item.key));

const SideBar: React.FC<SideBarProps> = ({ page }) => {
    const now = new Date();
    const [moreAnchor, setMoreAnchor] = useState<null | HTMLElement>(null);
    const { data: alerts = [] } = useQuery<BudgetAlert[]>({
        queryKey: ["budgetAlerts", getUserId(), now.getMonth() + 1, now.getFullYear()],
        queryFn: () => getBudgetAlerts(getUserId(), now.getMonth() + 1, now.getFullYear()),
        retry: false,
        staleTime: 60_000,
    });
    const budgetAlertCount = alerts.filter(a => a.status === "WARNING" || a.status === "EXCEEDED").length;
    const isMoreActive = MOBILE_MORE_ITEMS.some((item) => item.key === page);

    return (
        <>
            <div className="sidebar">
                <div className="logo">
                    <span className="logo-mark">FM</span>
                </div>
                <nav>
                    <ul>
                        {NAV_ITEMS.map((item) => (
                            <li key={item.key}>
                                <Tooltip title={item.label} placement="right" arrow>
                                    <Link to={item.to} className={page === item.key ? "active" : ""}>
                                        {item.key === "budgets" && budgetAlertCount > 0 ? (
                                            <Badge badgeContent={budgetAlertCount} color="error">
                                                {item.icon}
                                            </Badge>
                                        ) : item.icon}
                                    </Link>
                                </Tooltip>
                            </li>
                        ))}
                    </ul>
                </nav>
            </div>

            <nav className="bottom-nav">
                {NAV_ITEMS.filter((item) => MOBILE_NAV_KEYS.includes(item.key)).map((item) => (
                    <Link key={item.key} to={item.to} className={page === item.key ? "active" : ""}>
                        {item.icon}
                        <span>{item.label === "Dashboard" ? "Início" : item.label}</span>
                    </Link>
                ))}
                <button
                    type="button"
                    className={isMoreActive ? "active" : ""}
                    onClick={(e) => setMoreAnchor(e.currentTarget)}
                >
                    {budgetAlertCount > 0 ? (
                        <Badge badgeContent={budgetAlertCount} color="error">
                            <MoreHorizIcon />
                        </Badge>
                    ) : <MoreHorizIcon />}
                    <span>Mais</span>
                </button>
            </nav>

            <Menu anchorEl={moreAnchor} open={Boolean(moreAnchor)} onClose={() => setMoreAnchor(null)}>
                {MOBILE_MORE_ITEMS.map((item) => (
                    <MenuItem
                        key={item.key}
                        component={Link}
                        to={item.to}
                        selected={page === item.key}
                        onClick={() => setMoreAnchor(null)}
                    >
                        <ListItemIcon>
                            {item.key === "budgets" && budgetAlertCount > 0 ? (
                                <Badge badgeContent={budgetAlertCount} color="error">
                                    {item.icon}
                                </Badge>
                            ) : item.icon}
                        </ListItemIcon>
                        <ListItemText>{item.label}</ListItemText>
                    </MenuItem>
                ))}
            </Menu>
        </>
    )
};

export { SideBar };
