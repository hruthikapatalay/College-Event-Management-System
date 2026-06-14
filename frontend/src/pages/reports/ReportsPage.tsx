import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import api from '@/services/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState('events');
  const [data, setData] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchReport = async (type: string) => {
    setLoading(true);
    setActiveTab(type);
    try {
      const res = await api.get(`/reports/${type}`);
      setData(Array.isArray(res.data.data) ? res.data.data : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport('events');
  }, []);

  const exportCsv = async (type: string) => {
    const res = await api.get(`/reports/${type}`, { params: { format: 'csv' }, responseType: 'text' });
    const blob = new Blob([res.data], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${type}-report.csv`;
    a.click();
  };

  const tabs = [
    { id: 'events', label: 'Events' },
    { id: 'attendance', label: 'Attendance' },
    { id: 'registrations', label: 'Registrations' },
    { id: 'departments', label: 'Departments' },
    { id: 'certificates', label: 'Certificates' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Reports</h1>
        <Button variant="outline" onClick={() => exportCsv(activeTab)}>
          <Download className="h-4 w-4 mr-2" />Export CSV
        </Button>
      </div>

      <div className="flex gap-2 flex-wrap">
        {tabs.map((tab) => (
          <Button key={tab.id} variant={activeTab === tab.id ? 'default' : 'outline'} size="sm" onClick={() => fetchReport(tab.id)}>
            {tab.label}
          </Button>
        ))}
      </div>

      <Card>
        <CardHeader><CardTitle className="capitalize">{activeTab} Report</CardTitle></CardHeader>
        <CardContent>
          {loading ? (
            <p>Loading...</p>
          ) : data.length === 0 ? (
            <p className="text-muted-foreground">No data available</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    {Object.keys(data[0]).filter((k) => !k.startsWith('_') && typeof data[0][k] !== 'object').slice(0, 6).map((key) => (
                      <th key={key} className="text-left p-2 font-medium">{key}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.slice(0, 50).map((row, i) => (
                    <tr key={i} className="border-b">
                      {Object.keys(data[0]).filter((k) => !k.startsWith('_') && typeof data[0][k] !== 'object').slice(0, 6).map((key) => (
                        <td key={key} className="p-2">{String(row[key] ?? '')}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
