import React from "react";
import { getInitials } from "../../utils/initials";
import "./Avatar.css";

interface AvatarProps {
    name?: string | null;
    email?: string | null;
    photoUrl?: string | null;
    size?: number;
}

const Avatar: React.FC<AvatarProps> = ({ name, email, photoUrl, size = 36 }) => (
    <span className="avatar" style={{ "--avatar-size": `${size}px` } as React.CSSProperties} aria-hidden="true">
        {photoUrl ? <img src={photoUrl} alt="" /> : getInitials(name, email)}
    </span>
);

export { Avatar };
