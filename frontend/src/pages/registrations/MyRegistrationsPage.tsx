import { useEffect, useState } from 'react';
import api from '@/services/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatDate } from '@/utils/cn';

export default function MyRegistrationsPage() {
  const [registrations, setRegistrations] = useState<Record<string, unknown>[]>([]);

  useEffect(() => {
    api.get('/registrations/my').then((res) => setRegistrations(res.data.data));
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">My Registrations</h1>
      {registrations.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">No registrations yet. Browse events to register!</CardContent></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {registrations.map((reg) => {
            const event = reg.event as Record<string, string>;
            return (
              <Card key={reg.id as string}>
                <CardHeader>
                  <div className="flex justify-between">
                    <CardTitle>{event.title}</CardTitle>
                    <Badge variant={reg.approvalStatus === 'approved' ? 'success' : reg.approvalStatus === 'rejected' ? 'destructive' : 'warning'}>
                      {reg.approvalStatus as string}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">{event.category} • {event.venue}</p>
                  <p className="text-sm text-muted-foreground mt-1">Registered: {formatDate(reg.registrationDate as string)}</p>
                  <Badge variant="outline" className="mt-2">Attendance: {reg.attendanceStatus as string}</Badge>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
