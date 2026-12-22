// Vendor website / social links: free-form input -> what we store. "" = empty, null = invalid.

/** Any http(s) site, "example.ge" allowed; stored as an https URL. */
export function normWebsite(input: string): string | null {
  const s = input.trim();
  if (!s) return "";
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    if (!u.hostname.includes(".") || u.username || u.password) return null;
    u.protocol = "https:";
    return u.href;
  } catch {
    return null;
  }
}

const FB_HOST = /^(?:www\.|m\.|web\.)?(?:facebook\.com|fb\.com)$/i;

/** Facebook page URL or bare page name; stored as an https facebook.com URL. */
export function normFacebook(input: string): string | null {
  let s = input.trim();
  if (!s) return "";
  if (!/[/.]/.test(s)) s = `facebook.com/${s.replace(/^@/, "")}`;
  const url = normWebsite(s);
  if (!url) return null;
  const u = new URL(url);
  return FB_HOST.test(u.hostname) && u.pathname.length > 1 ? url : null;
}

/** Instagram @handle or profile URL; stored as the bare handle. */
export function normInstagram(input: string): string | null {
  const s = input.trim();
  if (!s) return "";
  const m = s.match(/^(?:https?:\/\/)?(?:www\.)?instagram\.com\/([\w.]+)/i);
  const handle = m ? m[1] : s.replace(/^@/, "");
  return /^[\w.]{1,30}$/.test(handle) ? handle : null;
}
