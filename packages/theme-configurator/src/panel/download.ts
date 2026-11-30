/** Lets the browser save the data as a file. */
export function download(
  data: string | Uint8Array,
  fileName: string,
  type: string
): void {
  // A copy, so the bytes sit in a plain ArrayBuffer, as Blob wants them.
  const part = typeof data === 'string' ? data : new Uint8Array(data);
  const url = URL.createObjectURL(new Blob([part], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
