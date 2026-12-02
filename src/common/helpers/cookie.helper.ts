
export function getCookieValue(
    cookieHeader: string | undefined,
    cookieName: string,
    decode = false,
): string | null {
    if (!cookieHeader) return null;
    const cookie = cookieHeader
        .split(";")
        .map((item) => item.trim())
        .find((item) => item.startsWith(`${cookieName}=`));
    if (!cookie) return null;
    const value = cookie.substring(cookieName.length + 1);
    if (!value) return null;
    return decode ? decodeURIComponent(value) : value;
}
