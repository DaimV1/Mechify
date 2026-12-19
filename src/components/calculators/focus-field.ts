export function focusField(field: string) {
  const input = document.getElementById(field);
  if (
    !(input instanceof HTMLInputElement || input instanceof HTMLSelectElement) ||
    input.disabled ||
    (input instanceof HTMLInputElement && input.readOnly)
  )
    return;
  input.focus({ preventScroll: true });
  if (input instanceof HTMLInputElement) input.select();
  input.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
}
