import { useEffect, useState } from 'react';
import { QrCode, UserCheck } from 'lucide-react';
import api from '@/services/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function AttendancePage() {
  const [events, setEvents] = useState<Record<string, unknown>[]>([]);
  const [selectedEvent, setSelectedEvent] = useState('');
  const [registrations, setRegistrations] = useState<Record<string, unknown>[]>([]);
  const [attendance, setAttendance] = useState<Record<string, unknown> | null>(null);
  const [qrData, setQrData] = useState<string | null>(null);

  useEffect(() => {
    api.get('/events', { params: { limit: 50 } }).then((res) => setEvents(res.data.data.events));
  }, []);

  useEffect(() => {
    if (selectedEvent) {
      api.get(`/registrations/event/${selectedEvent}`).then((res) => setRegistrations(res.data.data.registrations));
      api.get(`/attendance/event/${selectedEvent}`).then((res) => setAttendance(res.data.data));
    }
  }, [selectedEvent]);

  const markAttendance = async (studentId: string) => {
    await api.post('/attendance/mark', { eventId: selectedEvent, studentId });
    api.get(`/attendance/event/${selectedEvent}`).then((res) => setAttendance(res.data.data));
  };

  const generateQr = async () => {
    const res = await api.post('/attendance/qr/generate', { eventId: selectedEvent, durationMinutes: 30 });
    setQrData(res.data.data.qrDataUrl);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Attendance Management</h1>

      <div className="flex gap-4 flex-wrap">
        <select
          className="h-10 rounded-md border px-3 text-sm min-w-[200px]"
          value={selectedEvent}
          onChange={(e) => setSelectedEvent(e.target.value)}
        >
          <option value="">Select Event</option>
          {events.map((e) => (
            <option key={e.id as string} value={e.id as string}>{e.title as string}</option>
          ))}
        </select>
        {selectedEvent && (
          <>
            <Button onClick={generateQr}><QrCode className="h-4 w-4 mr-2" />Generate QR</Button>
          </>
        )}
      </div>

      {attendance && (
        <div className="grid gap-4 md:grid-cols-3">
          <Card><CardContent className="pt-6"><p className="text-sm text-muted-foreground">Present</p><p className="text-2xl font-bold">{attendance.totalPresent as number}</p></CardContent></Card>
          <Card><CardContent className="pt-6"><p className="text-sm text-muted-foreground">Registered</p><p className="text-2xl font-bold">{attendance.totalRegistered as number}</p></CardContent></Card>
          <Card><CardContent className="pt-6"><p className="text-sm text-muted-foreground">Rate</p><p className="text-2xl font-bold">{Math.round(attendance.percentage as number)}%</p></CardContent></Card>
        </div>
      )}

      {qrData && (
        <Card>
          <CardHeader><CardTitle>QR Code for Attendance</CardTitle></CardHeader>
          <CardContent className="flex justify-center">
            <img src={qrData} alt="Attendance QR Code" className="max-w-xs" />
          </CardContent>
        </Card>
      )}

      {selectedEvent && (
        <Card>
          <CardHeader><CardTitle>Registrations</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {registrations.map((reg) => {
                const student = reg.student as Record<string, string>;
                return (
                  <div key={reg.id as string} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <p className="font-medium">{student.firstName} {student.lastName}</p>
                      <p className="text-sm text-muted-foreground">{student.rollNumber} • {student.department}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={reg.approvalStatus === 'approved' ? 'success' : 'warning'}>
                        {reg.approvalStatus as string}
                      </Badge>
                      {reg.approvalStatus === 'approved' && (
                        <Button size="sm" variant="outline" onClick={() => markAttendance(student.id)}>
                          <UserCheck className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
