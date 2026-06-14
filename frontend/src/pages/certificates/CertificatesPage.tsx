import { useEffect, useState } from 'react';
import { Download, Award } from 'lucide-react';
import api from '@/services/api';
import { useAuthStore } from '@/stores/authStore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatDate } from '@/utils/cn';

export default function CertificatesPage() {
  const { user } = useAuthStore();
  const [certificates, setCertificates] = useState<Record<string, unknown>[]>([]);
  const [events, setEvents] = useState<Record<string, unknown>[]>([]);
  const [selectedEvent, setSelectedEvent] = useState('');

  useEffect(() => {
    if (user?.role === 'student') {
      api.get('/certificates/my').then((res) => setCertificates(res.data.data));
    } else {
      api.get('/events', { params: { limit: 50 } }).then((res) => setEvents(res.data.data.events));
    }
  }, [user?.role]);

  const generateForEvent = async () => {
    await api.post('/certificates/generate', { eventId: selectedEvent });
    alert('Certificates generated for all attendees!');
  };

  if (user?.role !== 'student') {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Certificate Management</h1>
        <Card>
          <CardHeader><CardTitle>Generate Certificates</CardTitle></CardHeader>
          <CardContent className="flex gap-4">
            <select className="h-10 rounded-md border px-3 text-sm flex-1" value={selectedEvent} onChange={(e) => setSelectedEvent(e.target.value)}>
              <option value="">Select Event</option>
              {events.map((e) => <option key={e.id as string} value={e.id as string}>{e.title as string}</option>)}
            </select>
            <Button onClick={generateForEvent} disabled={!selectedEvent}>
              <Award className="h-4 w-4 mr-2" />Generate All
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">My Certificates</h1>
      {certificates.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">No certificates earned yet. Attend events to earn certificates!</CardContent></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {certificates.map((cert) => (
            <Card key={cert.id as string}>
              <CardHeader>
                <div className="flex justify-between">
                  <CardTitle className="text-lg">{(cert.event as Record<string, string>)?.title}</CardTitle>
                  <Badge variant="success">Verified</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="text-sm text-muted-foreground">Certificate No: {cert.certificateNumber as string}</p>
                <p className="text-sm text-muted-foreground">Issued: {formatDate(cert.issueDate as string)}</p>
                {cert.certificateUrl ? (
                  <a href={`http://localhost:5000${cert.certificateUrl as string}`} target="_blank" rel="noreferrer">
                    <Button size="sm" variant="outline"><Download className="h-4 w-4 mr-2" />Download PDF</Button>
                  </a>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
