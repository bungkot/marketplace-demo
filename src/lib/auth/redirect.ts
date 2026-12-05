export function getSafeRedirectPath(path: string | undefined): string {
  if (!path || !path.startsWith("/") || path.startsWith("//")) {
    return "/";
  }

  try {
    const redirectUrl = new URL(path, "https://marketplace.invalid");
    if (redirectUrl.origin !== "https://marketplace.invalid") {
      return "/";
    }

    return `${redirectUrl.pathname}${redirectUrl.search}${redirectUrl.hash}`;
  } catch {
    return "/";
  }
}
