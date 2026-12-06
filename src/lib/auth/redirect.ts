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

export function getSignInRedirectUrl(requestUrl: URL): URL {
  const redirectUrl = new URL("/auth", requestUrl);
  redirectUrl.searchParams.set(
    "next",
    `${requestUrl.pathname}${requestUrl.search}`,
  );
  return redirectUrl;
}
