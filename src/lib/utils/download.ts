/** Saves a file the app already has on the person's device. */
export function saveBlob(name: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  // Safari starts the download after this call returns.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** The same for text. */
export function downloadFile(name: string, text: string, type: string): void {
  // Excel reads UTF-8 (₦, accented names) correctly only with a byte-order mark, which fetching the text strips.
  const body = type.startsWith("text/csv") && !text.startsWith("\uFEFF") ? `\uFEFF${text}` : text;
  saveBlob(name, new Blob([body], { type }));
}
