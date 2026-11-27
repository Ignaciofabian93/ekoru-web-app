import { proxySessionPost } from "@/lib/api/sessionProxy";

// Emails a new sign-in code for an open challenge (WEB-20).
export function POST(req: Request) {
  return proxySessionPost(req, "/session/auth/resend");
}
