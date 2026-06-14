import { useEffect, useState } from 'react';
import api from '@/services/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useThemeStore } from '@/stores/authStore';

export default function SettingsPage() {
  const { theme, setTheme } = useThemeStore();
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [branding, setBranding] = useState({
    college_name: '',
    primary_color: '#2563eb',
    secondary_color: '#1e40af',
    footer_text: '',
  });

  useEffect(() => {
    api.get('/settings/branding').then((res) => {
      setBranding((prev) => ({ ...prev, ...res.data.data }));
    });
    api.get('/settings').then((res) => {
      const map: Record<string, string> = {};
      res.data.data.forEach((s: { settingName: string; settingValue: string }) => {
        map[s.settingName] = s.settingValue;
      });
      setSettings(map);
    });
  }, []);

  const saveBranding = async () => {
    await api.put('/settings/branding', branding);
    alert('Branding updated!');
  };

  const saveTheme = async () => {
    await api.put('/settings/theme', { mode: theme, ...branding });
    setTheme(theme);
    alert('Theme saved!');
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-3xl font-bold">System Settings</h1>

      <Card>
        <CardHeader><CardTitle>Branding</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>College Name</Label>
            <Input value={branding.college_name} onChange={(e) => setBranding({ ...branding, college_name: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Primary Color</Label>
              <Input type="color" value={branding.primary_color} onChange={(e) => setBranding({ ...branding, primary_color: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Secondary Color</Label>
              <Input type="color" value={branding.secondary_color} onChange={(e) => setBranding({ ...branding, secondary_color: e.target.value })} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Footer Text</Label>
            <Input value={branding.footer_text} onChange={(e) => setBranding({ ...branding, footer_text: e.target.value })} />
          </div>
          <Button onClick={saveBranding}>Save Branding</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Theme</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4">
            <Button variant={theme === 'light' ? 'default' : 'outline'} onClick={() => setTheme('light')}>Light Mode</Button>
            <Button variant={theme === 'dark' ? 'default' : 'outline'} onClick={() => setTheme('dark')}>Dark Mode</Button>
          </div>
          <Button onClick={saveTheme}>Save Theme</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>System Configuration</CardTitle></CardHeader>
        <CardContent>
          <dl className="space-y-2">
            {Object.entries(settings).map(([key, value]) => (
              <div key={key} className="flex justify-between py-2 border-b">
                <dt className="font-medium capitalize">{key.replace(/_/g, ' ')}</dt>
                <dd className="text-muted-foreground">{value}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
