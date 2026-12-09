/** 1.5 -> "1½", 0.5 -> "½", 2 -> "2" */
export function fmtPoints(n: number): string {
    const whole = Math.floor(n);
    const half = n - whole >= 0.5;
    if (!half) return String(whole);
    return whole === 0 ? '½' : `${whole}½`;
}
