/** All money is integer paisa. 1 PKR = 100 paisa. Never use floats. */

export function pkrToPaisa(pkr: number): number {
  return Math.round(pkr * 100);
}

export function paisaToPkr(paisa: number): number {
  return paisa / 100;
}

/** Format paisa as Indian-grouped PKR display e.g. 8,94,240 */
export function formatPkr(paisa: number, opts?: { showCurrency?: boolean }): string {
  const pkr = Math.round(paisa / 100);
  const abs = Math.abs(pkr);
  const str = abs.toString();
  let formatted: string;
  if (str.length <= 3) {
    formatted = str;
  } else {
    const last3 = str.slice(-3);
    const rest = str.slice(0, -3);
    const grouped = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",");
    formatted = `${grouped},${last3}`;
  }
  const signed = pkr < 0 ? `-${formatted}` : formatted;
  return opts?.showCurrency ? `PKR ${signed}` : signed;
}

/** Compact lac/crore display for KPIs e.g. 42.8L */
export function formatPkrCompact(paisa: number): string {
  const pkr = paisa / 100;
  if (Math.abs(pkr) >= 10_000_000) {
    return `${(pkr / 10_000_000).toFixed(2).replace(/\.?0+$/, "")}Cr`;
  }
  if (Math.abs(pkr) >= 100_000) {
    return `${(pkr / 100_000).toFixed(1).replace(/\.0$/, "")}L`;
  }
  return formatPkr(paisa);
}
