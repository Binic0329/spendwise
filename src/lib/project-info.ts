/** Format the package name for the home page, with a default for blank names. */
export function getProjectDisplayName(packageName: string): string {
  const name = packageName.trim();

  return name ? name.charAt(0).toUpperCase() + name.slice(1) : "Spendwise";
}
