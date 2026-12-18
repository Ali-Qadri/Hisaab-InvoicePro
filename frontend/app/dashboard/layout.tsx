import '../app.css';
import AppShell from '@/components/AppShell';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <AppShell mode="business">{children}</AppShell>;
}
