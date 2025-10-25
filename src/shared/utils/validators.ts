
export type UsernameErrorCode = "invalid_format" | "username_reserved";

const RESERVED_USERNAMES = new Set([
    "admin", "support", "about", "terms", "privacy", "api",
]);

export function normalizeUsername(raw: string) {
    return raw.trim().toLowerCase();
}

export function isNonEmptyTrimmed(s: string) {
    return s.trim().length > 0;
}

export function validateUsername(raw: string): string {
    const slug = normalizeUsername(raw);
    // store as lowercase
    if (!/^[a-z0-9._-]{3,20}$/.test(slug)) {
        const err: any = new Error("Please use 3-20 chars with letters, numbers, and symbols . _ - only.");
        err.code = "invalid_format" as UsernameErrorCode;
        throw err;
    }
    if (RESERVED_USERNAMES.has(slug)) {
        const err: any = new Error("The username is reserved.");
        err.code = "username_reserved" as UsernameErrorCode;
        throw err;
    }
    return slug;
}

export function validateGroupName(name: string) {
    const n = name.trim();
    if (!n) return "Group name is required.";
    if (n.length < 2) return "Group name must be at least 2 characters.";
    if (n.length > 40) return "Group name must be at most 40 characters.";
    return null;
}

export function validateGroupId(id: string) {
    const s = id.trim();
    if (!s) return "Group ID is required.";
    if (!/^[A-Za-z0-9_-]{8,}$/.test(s)) return "Invalid Group ID format.";
    return null;
}
