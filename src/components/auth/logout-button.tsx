import { signOut } from "@/auth";
import { Button } from "@/components/ui/button";

type LogoutButtonProps = {
  redirectTo?: string;
  label?: string;
  variant?: "default" | "secondary" | "ghost" | "outline" | "danger";
  size?: "default" | "sm" | "lg" | "icon";
  className?: string;
};

export function LogoutButton({
  redirectTo = "/login",
  label = "Logout",
  variant = "ghost",
  size = "sm",
  className,
}: LogoutButtonProps) {
  async function logoutAction() {
    "use server";

    await signOut({
      redirectTo,
    });
  }

  return (
    <form action={logoutAction}>
      <Button type="submit" variant={variant} size={size} className={className}>
        {label}
      </Button>
    </form>
  );
}
