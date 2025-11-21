import { PageHeader } from "@/components/page-header";
import { UsersClient } from "./users-client";
import { users } from "@/lib/data";

// This is a server component, so we can't use the useUser hook here directly.
// For a real app, you would get the user session from the server context (e.g., cookies, headers).
// For this mock, we'll assume we can check the first user's role as a stand-in for the current user.
// In the client component, we will use the actual context.

export default function UsersPage() {
  // A real implementation would involve server-side session checking
  const currentUserIsAdmin = users[0].role === "Admin";

  return (
    <>
      <PageHeader
        title="User Management"
        description="Manage user accounts and their roles in the system."
      />
      <UsersClient />
    </>
  );
}
