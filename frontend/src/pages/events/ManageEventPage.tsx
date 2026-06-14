import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '@/services/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatDate } from '@/utils/cn';

interface EventDetails {
  id: string;
  title: string;
  description: string;
  category: string;
  venue: string;
  startDate: string;
  endDate: string;
  status: string;
  maxParticipants?: number;
  _count?: { registrations: number };
}

interface Registration {
  id: string;
  approvalStatus: string;
  student: {
    firstName: string;
    lastName: string;
    rollNumber: string;
    department: string;
  };
}

export default function ManageEventPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState<EventDetails | null>(null);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchEventData = async () => {
    try {
      const [eventRes, regRes] = await Promise.all([
        api.get(`/events/${id}`),
        api.get(`/registrations/event/${id}`)
      ]);
      setEvent(eventRes.data.data);
      setRegistrations(regRes.data.data.registrations);
    } catch (error) {
      console.error(error);
      alert('Failed to load event data');
      navigate('/events');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEventData();
  }, [id]);

  const handleStatusChange = async (action: 'publish' | 'cancel') => {
    try {
      await api.patch(`/events/${id}/${action}`);
      fetchEventData();
    } catch (error) {
      alert(`Failed to ${action} event`);
    }
  };

  const handleRegistration = async (regId: string, action: 'approve' | 'reject') => {
    try {
      await api.patch(`/registrations/${regId}/${action}`);
      fetchEventData();
    } catch (error) {
      alert(`Failed to ${action} registration`);
    }
  };

  if (loading) return <div className="flex justify-center p-8">Loading event...</div>;
  if (!event) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">{event.title}</h1>
          <p className="text-muted-foreground">{event.category} - {event.venue}</p>
        </div>
        <div className="flex gap-2">
          {event.status === 'draft' && (
            <Button onClick={() => handleStatusChange('publish')}>Publish Event</Button>
          )}
          {(event.status === 'published' || event.status === 'ongoing') && (
            <Button variant="destructive" onClick={() => handleStatusChange('cancel')}>Cancel Event</Button>
          )}
          <Button variant="outline" onClick={() => navigate('/events')}>Back</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Event Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Status</p>
                <Badge variant={event.status === 'published' ? 'default' : 'secondary'} className="mt-1">
                  {event.status}
                </Badge>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Dates</p>
                <p className="text-sm">{formatDate(event.startDate)} - {formatDate(event.endDate)}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Registrations</p>
                <p className="text-sm">{event._count?.registrations || 0} / {event.maxParticipants || 'Unlimited'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Description</p>
                <p className="text-sm mt-1">{event.description}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="md:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Registrations</CardTitle>
              <CardDescription>Manage students who have registered for this event.</CardDescription>
            </CardHeader>
            <CardContent>
              {registrations.length === 0 ? (
                <p className="text-muted-foreground py-4 text-center">No registrations yet.</p>
              ) : (
                <div className="space-y-4">
                  {registrations.map(reg => (
                    <div key={reg.id} className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 border rounded-lg gap-4">
                      <div>
                        <p className="font-medium">{reg.student.firstName} {reg.student.lastName}</p>
                        <p className="text-sm text-muted-foreground">{reg.student.rollNumber} • {reg.student.department}</p>
                        <Badge variant={reg.approvalStatus === 'approved' ? 'default' : reg.approvalStatus === 'rejected' ? 'destructive' : 'secondary'} className="mt-2">
                          {reg.approvalStatus}
                        </Badge>
                      </div>
                      <div className="flex gap-2">
                        {reg.approvalStatus === 'pending' && (
                          <>
                            <Button size="sm" onClick={() => handleRegistration(reg.id, 'approve')}>Approve</Button>
                            <Button size="sm" variant="destructive" onClick={() => handleRegistration(reg.id, 'reject')}>Reject</Button>
                          </>
                        )}
                        {reg.approvalStatus === 'approved' && (
                          <Button size="sm" variant="destructive" onClick={() => handleRegistration(reg.id, 'reject')}>Revoke</Button>
                        )}
                        {reg.approvalStatus === 'rejected' && (
                          <Button size="sm" variant="outline" onClick={() => handleRegistration(reg.id, 'approve')}>Approve</Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
