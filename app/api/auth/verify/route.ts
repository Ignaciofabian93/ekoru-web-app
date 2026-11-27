import { proxySessionPost } from "@/lib/api/sessionProxy";

// The second sign-in step (WEB-20): the emailed code. Sets the session cookies.
export function POST(req: Request) {
  return proxySessionPost(req, "/session/auth/verify");
}
