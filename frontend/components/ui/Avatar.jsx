"use client";

import Image from "next/image";

const Avatar = ({
  src,
  name = "User",
  size = "md",
  status,
  className = "",
}) => {
  const sizes = {
    sm: "avatar-sm",
    md: "avatar-md",
    lg: "avatar-lg",
    xl: "avatar-xl",
  };

  const initials = name
    .trim()
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");

  return (
    <div className={`avatar-wrapper ${sizes[size]} ${className}`}>
      {src ? (
        <Image
          src={src}
          alt={`${name}'s profile`}
          fill
          sizes="100px"
          className="avatar-image"
        />
      ) : (
        <span className="avatar-initials">{initials || "U"}</span>
      )}

      {status && (
        <span className={`avatar-status avatar-status-${status}`} />
      )}
    </div>
  );
};

export default Avatar;