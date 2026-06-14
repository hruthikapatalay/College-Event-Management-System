import { useEffect, useState } from 'react';
import { Plus, MapPin, Calendar, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '@/services/api';
import { useAuthStore } from '@/stores/authStore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatDate } from '@/utils/cn';

interface Event {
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

const statusVariant: Record<string, 'default' | 'secondary' | 'success' | 'warning' | 'destructive'> = {
  draft: 'secondary',
  published: 'default',
  ongoing: 'success',
  completed: 'warning',
  cancelled: 'destructive',
};

export default function EventsPage() {
  const { user } = useAuthStore();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    api.get('/events', { params: { limit: 50, status: user?.role === 'student' ? 'published' : undefined } })
      .then((res) => setEvents(res.data.data.events))
      .finally(() => setLoading(false));
  }, [user?.role]);

  const handleRegister = async (eventId: string) => {
    try {
      await api.post('/registrations', { eventId });
      alert('Registration submitted successfully!');
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: { message?: string } } } };
      alert(axiosErr.response?.data?.error?.message || 'Registration failed');
    }
  };

  const filtered = filter
    ? events.filter((e) => e.category === filter || e.status === filter)
    : events;

  const categories = [...new Set(events.map((e) => e.category))];

  if (loading) return <div className="flex justify-center h-64 items-center">Loading events...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Events</h1>
          <p className="text-muted-foreground">Browse and manage college events</p>
        </div>
        {(user?.role === 'admin' || user?.role === 'coordinator') && (
          <Link to="/events/create">
            <Button><Plus className="h-4 w-4 mr-2" />Create Event</Button>
          </Link>
        )}
      </div>

      <div className="flex gap-2 flex-wrap">
        <Button variant={filter === '' ? 'default' : 'outline'} size="sm" onClick={() => setFilter('')}>All</Button>
        {categories.map((cat) => (
          <Button key={cat} variant={filter === cat ? 'default' : 'outline'} size="sm" onClick={() => setFilter(cat)}>
            {cat}
          </Button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((event) => (
          <Card key={event.id} className="hover:shadow-md transition-shadow">
            <CardHeader>
              <div className="flex justify-between items-start">
                <Badge variant={statusVariant[event.status] || 'default'}>{event.status}</Badge>
                <Badge variant="outline">{event.category}</Badge>
              </div>
              <CardTitle className="mt-2">{event.title}</CardTitle>
              <CardDescription className="line-clamp-2">{event.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <MapPin className="h-4 w-4" />{event.venue}
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="h-4 w-4" />{formatDate(event.startDate)} - {formatDate(event.endDate)}
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Users className="h-4 w-4" />
                {event._count?.registrations ?? 0}
                {event.maxParticipants ? ` / ${event.maxParticipants}` : ''} registered
              </div>
              <div className="flex gap-2 pt-2">
                {user?.role === 'student' && event.status === 'published' && (
                  <Button size="sm" onClick={() => handleRegister(event.id)}>Register</Button>
                )}
                {(user?.role === 'admin' || user?.role === 'coordinator') && (
                  <>
                    {event.status === 'draft' && (
                      <Button size="sm" variant="outline" onClick={() => api.patch(`/events/${event.id}/publish`).then(() => window.location.reload())}>
                        Publish
                      </Button>
                    )}
                    <Link to={`/events/${event.id}`}>
                      <Button size="sm" variant="outline">Manage</Button>
                    </Link>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
