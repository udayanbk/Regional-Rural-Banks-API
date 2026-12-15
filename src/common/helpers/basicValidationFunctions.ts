
exports.validISTDate = (dateValue: string): Date => {
    const value = String(dateValue ?? '').trim();

    // Validate Indian date format: DD/MM/YYYY
    const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);

    if (!match) {
        throw new Error('Invalid Date : expected DD/MM/YYYY');
    }

    const [, dd, mm, yyyy] = match;

    const day = Number(dd);
    const month = Number(mm);
    const year = Number(yyyy);

    // Validate actual calendar date
    const date = new Date(year, month - 1, day);

    if (
        date.getDate() !== day ||
        date.getMonth() !== month - 1 ||
        date.getFullYear() !== year
    ) {
        throw new Error('Invalid Date : incorrect date value');
    }

    // Get today's date in IST (UTC + 05:30)
    const nowIST = new Date(
        Date.now() + (330 + new Date().getTimezoneOffset()) * 60 * 1000
    );

    const todayIST = Date.UTC(
        nowIST.getUTCFullYear(),
        nowIST.getUTCMonth(),
        nowIST.getUTCDate()
    );

    const inputDate = Date.UTC(year, month - 1, day);

    // Reject past dates
    if (inputDate < todayIST) {
        throw new Error('Invalid Date : older dates are not allowed');
    }

    return date;
};
