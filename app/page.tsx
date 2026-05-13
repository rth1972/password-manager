import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import App from "@/components/App";
import SessionWrapper from "@/components/SessionWrapper";

export default async function Page() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");
  return (
    <SessionWrapper>
      <App />
    </SessionWrapper>
  );
}
