export function isNavItemActive(pathname: string, href: string) {
  if (href === "/knowledge/new") {
    return pathname === "/knowledge/new";
  }

  if (href === "/knowledge") {
    if (pathname === "/knowledge/new") return false;
    return pathname === "/knowledge" || /^\/knowledge\/[^/]+$/.test(pathname);
  }

  if (href === "/dashboard") {
    return pathname === "/dashboard";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}
