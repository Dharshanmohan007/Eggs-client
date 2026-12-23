export const formatPaiseToInr = (paise) => {
  if (paise === null || paise === undefined) return "Not Set";
  const num = Number(paise);
  if (!Number.isFinite(num)) return "Invalid";
  const sign = num < 0 ? "-" : "";
  const abs = Math.abs(Math.trunc(num));
  const whole = Math.floor(abs / 100);
  const frac = String(abs % 100).padStart(2, "0");
  return `${sign}₹${new Intl.NumberFormat("en-IN").format(whole)}.${frac}`;
};

export const parseRupeesInputToPaise = (rawInput) => {
  if (rawInput === null || rawInput === undefined) return null;
  const trimmed = String(rawInput).trim();
  if (trimmed === "") return null;
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return NaN;

  const [wholeStr, fracStr = ""] = trimmed.split(".");
  const whole = Number.parseInt(wholeStr, 10);
  const frac = Number.parseInt(fracStr.padEnd(2, "0"), 10);
  const paise = whole * 100 + frac;
  return Number.isSafeInteger(paise) ? paise : NaN;
};

export const formatPaiseInputValue = (paise) => {
  if (paise === null || paise === undefined) return "";
  const abs = Math.abs(Math.trunc(Number(paise)));
  const whole = Math.floor(abs / 100);
  const frac = String(abs % 100).padStart(2, "0");
  return `${whole}.${frac}`;
};
