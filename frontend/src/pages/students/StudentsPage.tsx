import { useEffect, useState } from 'react';
import api from '@/services/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function StudentsPage() {
  const [students, setStudents] = useState<Record<string, unknown>[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.get('/students', { params: { search, limit: 50 } }).then((res) => setStudents(res.data.data.students));
  }, [search]);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Students</h1>
        <input
          placeholder="Search students..."
          className="h-10 rounded-md border px-3 text-sm w-64"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <Card>
        <CardHeader><CardTitle>All Students ({students.length})</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-2">
            {students.map((student) => (
              <div key={student.id as string} className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <p className="font-medium">{student.firstName as string} {student.lastName as string}</p>
                  <p className="text-sm text-muted-foreground">
                    {student.rollNumber as string} • {student.department as string} • Year {student.year as number}
                  </p>
                </div>
                <Badge variant="outline">{student.email as string}</Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
