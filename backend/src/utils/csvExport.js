/**
 * Manual CSV formatting helpers (no external CSV-writing libraries).
 * Follows RFC 4180 quoting rules so commas, quotes, and newlines inside
 * field values do not break columns.
 */

/**
 * Escapes a single cell value for CSV output.
 * Wraps the value in double quotes if it contains a comma, quote, or newline,
 * and doubles any internal double-quote characters.
 */
const escapeCsvValue = (value) => {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

/**
 * Formats an array of values into a single CSV line ending with "\n".
 */
const formatCsvRow = (values) => {
  return `${values.map(escapeCsvValue).join(',')}\n`;
};

module.exports = { escapeCsvValue, formatCsvRow };
