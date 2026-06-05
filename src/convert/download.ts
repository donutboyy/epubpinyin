export function downloadBlob(data: Uint8Array, filename: string): void {
  const blob = new Blob([data], { type: "application/epub+zip" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
