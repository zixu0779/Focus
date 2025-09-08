export function isNonEmptyTrimmed(s: string) {
    return s.trim().length > 0;
}

export function validateGroupName(name: string) {
    const n = name.trim();
    if (!n) return "Group name is required.";
    if (n.length < 2) return "Group name must be at least 2 characters.";
    if (n.length > 40) return "Group name must be at most 40 characters.";
    return null;
}

// Firestore 随机 ID 通常是 20 位字母数字；为了兼容手输，这里只做“看起来像”的校验
export function validateGroupIdLike(id: string) {
    const s = id.trim();
    if (!s) return "Group ID is required.";
    if (!/^[A-Za-z0-9_-]{8,}$/.test(s)) return "Invalid Group ID format.";
    return null;
}
