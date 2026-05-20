import { redirect } from "next/navigation";

import { auth, signIn } from "@/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

async function loginAction(formData: FormData) {
  "use server";

  const identifier = String(formData.get("identifier") ?? "");
  const password = String(formData.get("password") ?? "");

  await signIn("credentials", {
    identifier,
    password,
    redirectTo: "/account",
  });
}

export default async function LoginPage() {
  const session = await auth();

  if (session?.user) {
    redirect("/account");
  }

  return (
    <Card className="mx-auto mt-8 w-full max-w-md">
      <CardHeader>
        <CardTitle>Login</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={loginAction} className="space-y-3">
          <Input name="identifier" placeholder="Email or +880 phone" required />
          <Input name="password" type="password" placeholder="Password" required />
          <Button type="submit" className="w-full">
            Sign in
          </Button>
          <p className="text-xs text-slate-500">
            Demo Admin: admin@epharma.bd / Admin@123
            <br />
            Demo Customer: customer@epharma.bd / Customer@123
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
