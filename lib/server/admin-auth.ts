export function isNexoraOwner(email?: string | null): boolean {
  if (!email) return false;
  const owners = (process.env.NEXORA_ADMIN_EMAILS || "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  return owners.length === 1 && owners[0] === email.trim().toLowerCase();
}
