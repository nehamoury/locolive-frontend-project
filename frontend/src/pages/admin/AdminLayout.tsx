import { Outlet } from 'react-router-dom';
import { AdminSidebar } from '../../components/admin/AdminSidebar';
import { AdminHeader } from '../../components/admin/AdminHeader';
import { useAdminWebSocket } from '../../hooks/useAdminWebSocket';

export function AdminLayout() {
  // Single authenticated admin WebSocket shared across Dashboard, Live Map, and Logs
  useAdminWebSocket();

  return (
    <div className="admin-dashdark min-h-screen bg-[var(--admin-bg)] text-[var(--admin-text)]">
      <AdminSidebar />
      <div className="ml-0 lg:ml-60 flex flex-col min-h-screen">
        <AdminHeader />
        <main className="flex-1 min-h-[calc(100vh-56px)]">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
