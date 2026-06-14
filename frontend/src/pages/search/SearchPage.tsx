import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '@/services/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function SearchPage() {
  const [params] = useSearchParams();
  const query = params.get('q') || '';
  const [results, setResults] = useState<Record<string, unknown[]>>({});

  useEffect(() => {
    if (query) {
      api.get('/search', { params: { q: query } }).then((res) => setResults(res.data.data));
    }
  }, [query]);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Search Results for "{query}"</h1>

      {['students', 'events', 'certificates'].map((type) => (
        <Card key={type}>
          <CardHeader><CardTitle className="capitalize">{type}</CardTitle></CardHeader>
          <CardContent>
            {(results[type] || []).length === 0 ? (
              <p className="text-muted-foreground text-sm">No {type} found</p>
            ) : (
              <div className="space-y-2">
                {((results[type] || []) as Record<string, unknown>[]).map((item) => (
                  <div key={item.id as string} className="p-3 border rounded-lg">
                    <p className="font-medium">
                      {(item.title as string) || `${item.firstName as string} ${item.lastName as string}` || (item.certificateNumber as string)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
