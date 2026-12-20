import { Suspense } from "react";
import LoginForm from "./login-form";

async function LoginGate({
  searchParams,
}: {
  searchParams: Promise<{ galat?: string }>;
}) {
  const { galat } = await searchParams;
  return <LoginForm galatTautanAwal={galat === "tautan"} />;
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ galat?: string }>;
}) {
  return (
    <Suspense fallback={<LoginForm galatTautanAwal={false} />}>
      <LoginGate searchParams={searchParams} />
    </Suspense>
  );
}
