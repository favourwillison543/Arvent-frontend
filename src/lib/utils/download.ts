/** Saves text the app already has as a file on the person's device. */
export function downloadFile(name: string, text: string, type: string): void {
  // Excel reads UTF-8 (₦, accented names) correctly only with a byte-order mark, which fetching the text strips.
  const body = type.startsWith("text/csv") && !text.startsWith("\uFEFF") ? `\uFEFF${text}` : text;
  const url = URL.createObjectURL(new Blob([body], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
