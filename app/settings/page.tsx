import { InformationalPage } from "@/components/informational-page";

export default function SettingsPage() {
  return <InformationalPage title="Project settings" description="CloudWise configuration is kept in environment variables so Supabase credentials are never committed to the repository." nextStep="Follow the Supabase setup steps in the README before submitting your first workload." />;
}
