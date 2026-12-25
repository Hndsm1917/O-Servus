/** Long enough for every browser to have read the text after `click()` has returned. */
const KEEP_MS = 60_000;

/** Offers a text as a download. It is made in the browser and goes nowhere else. */
export function saveFile(name: string, text: string, type: string): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), KEEP_MS);
}
