/** Guest seat routes are public; they must not advertise account authentication. */
export function isElephantGuestPath(pathname: string): boolean {
  return (
    pathname === "/join" ||
    /^\/(we|trivia|bingo|party)\/join\/?$/.test(pathname) ||
    /^\/(we|trivia|bingo|party)\/play\/[^/]+\/?$/.test(pathname) ||
    /^\/we\/rejoin\/[^/]+\/?$/.test(pathname)
  );
}
