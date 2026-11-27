import { proxySessionPost } from "@/lib/api/sessionProxy";

// Email and password. When the seller turned two-step verification on, the
// answer is a challenge instead of cookies (WEB-20); see ../verify.
export function POST(req: Request) {
  return proxySessionPost(req, "/session/auth");
}
