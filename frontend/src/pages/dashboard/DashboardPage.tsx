import { useEffect, useState } from 'react';
import { Users, Calendar, ClipboardList, Award, TrendingUp, Activity } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import api from '@/services/api';
import { useAuthStore } from '@/stores/authStore';
import { StatCard } from '@/components/dashboard/StatCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatDate } from '@/utils/cn';

const COLORS = ['#2563eb', '#7c3aed', '#db2777', '#ea580c', '#16a34a'];

export default function DashboardPage() {
  const { user } = useAuthStore();
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard').then((res) => {
      setData(res.data.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="flex items-center justify-center h-64">Loading dashboard...</div>;
  }

  if (user?.role === 'admin') {
    const widgets = data?.widgets as Record<string, number> | undefined;
    const charts = data?.charts as Record<string, unknown[]> | undefined;

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Admin Dashboard</h1>
          <p className="text-muted-foreground">Overview of college event management</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <StatCard title="Total Students" value={widgets?.totalStudents ?? 0} icon={Users} />
          <StatCard title="Total Events" value={widgets?.totalEvents ?? 0} icon={Calendar} />
          <StatCard title="Registrations" value={widgets?.totalRegistrations ?? 0} icon={ClipboardList} />
          <StatCard title="Certificates" value={widgets?.certificatesIssued ?? 0} icon={Award} />
          <StatCard title="Attendance %" value={`${widgets?.attendancePercentage ?? 0}%`} icon={TrendingUp} />
          <StatCard title="Active Events" value={widgets?.activeEvents ?? 0} icon={Activity} />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Monthly Registrations</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={(charts?.monthlyRegistrations as { month: string; count: number }[]) || []}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#2563eb" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Department Participation</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={(charts?.departmentParticipation as { department: string; count: number }[]) || []}
                    dataKey="count"
                    nameKey="department"
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    label
                  >
                    {((charts?.departmentParticipation as unknown[]) || []).map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (user?.role === 'coordinator') {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Coordinator Dashboard</h1>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatCard title="Managed Events" value={(data?.managedEvents as number) ?? 0} icon={Calendar} />
          <StatCard title="Registrations" value={(data?.registrationCounts as number) ?? 0} icon={ClipboardList} />
          <StatCard title="Attendance" value={(data?.attendanceStats as number) ?? 0} icon={TrendingUp} />
          <StatCard title="Pending Approvals" value={(data?.pendingApprovals as number) ?? 0} icon={Activity} />
        </div>
      </div>
    );
  }

  const upcoming = (data?.upcomingEvents as Record<string, unknown>[]) || [];
  const registered = (data?.registeredEvents as Record<string, unknown>[]) || [];
  const certificates = (data?.earnedCertificates as Record<string, unknown>[]) || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Welcome, {user?.student?.firstName || user?.username}!</h1>
        <p className="text-muted-foreground">Your event participation overview</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Upcoming Events" value={upcoming.length} icon={Calendar} />
        <StatCard title="Registered" value={registered.length} icon={ClipboardList} />
        <StatCard title="Certificates" value={certificates.length} icon={Award} />
        <StatCard title="Attendance Records" value={((data?.attendanceHistory as unknown[]) || []).length} icon={TrendingUp} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Upcoming Events</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {upcoming.length === 0 ? (
              <p className="text-muted-foreground text-sm">No upcoming events</p>
            ) : (
              upcoming.map((event) => (
                <div key={event.id as string} className="flex justify-between items-center p-3 rounded-lg border">
                  <div>
                    <p className="font-medium">{event.title as string}</p>
                    <p className="text-sm text-muted-foreground">{formatDate(event.startDate as string)}</p>
                  </div>
                  <Badge>{event.category as string}</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>My Certificates</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {certificates.length === 0 ? (
              <p className="text-muted-foreground text-sm">No certificates yet</p>
            ) : (
              certificates.map((cert) => (
                <div key={cert.id as string} className="flex justify-between items-center p-3 rounded-lg border">
                  <div>
                    <p className="font-medium">{(cert.event as Record<string, string>)?.title}</p>
                    <p className="text-sm text-muted-foreground">{cert.certificateNumber as string}</p>
                  </div>
                  <Badge variant="success">Earned</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
