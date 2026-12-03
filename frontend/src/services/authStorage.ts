export function getAccessToken(): string | null {
  for (const name of ["localStorage", "sessionStorage"] as const) {
    try {
      const token = window[name].getItem("cashPilotToken");
      if (token) return token;
    } catch {
      // A blocked storage area must not prevent the interface from rendering.
    }
  }
  return null;
}

export function clearAccessToken(): void {
  for (const name of ["localStorage", "sessionStorage"] as const) {
    try {
      window[name].removeItem("cashPilotToken");
    } catch {
      // The browser may deny access to storage in this session.
    }
  }
}
