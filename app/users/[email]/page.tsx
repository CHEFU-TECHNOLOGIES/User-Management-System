import { AdminDashboard } from "@/components/client/dashboard/admin-dashboard";
import { notFound } from "next/navigation";

export default async function UserPage({ params }: { params: Promise<{ email: string }> }) {
  const { email } = await params;
  let accountEmail: string;
  try {
    accountEmail = decodeURIComponent(email);
  } catch {
    notFound();
  }
  return <AdminDashboard userEmail={accountEmail} />;
}
