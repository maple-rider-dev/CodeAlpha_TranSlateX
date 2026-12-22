/** Copy text, falling back to execCommand where the async Clipboard API is unavailable (non-HTTPS). */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* permission denied: try the legacy path below */
  }
  try {
    const helper = document.createElement("textarea");
    helper.value = text;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.opacity = "0";
    document.body.appendChild(helper);
    helper.select();
    const copied = typeof document.execCommand === "function" && document.execCommand("copy");
    helper.remove();
    return copied;
  } catch {
    return false;
  }
}
