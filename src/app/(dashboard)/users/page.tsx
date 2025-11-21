import { PageHeader } from "@/components/page-header";
import { UsersClient } from "./users-client";

export default function UsersPage() {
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
