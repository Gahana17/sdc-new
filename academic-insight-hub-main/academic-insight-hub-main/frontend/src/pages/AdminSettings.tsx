import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

const AdminSettings = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ platformName: "Academic Insight Hub", eligibilityThreshold: "75", defaultSubjects: "Mathematics,Physics,Chemistry,English,Computer Science", csvDefaults: "id,name,email" });

  useEffect(() => {
    // load current settings if backend provides them
    const load = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch("http://localhost:5000/api/admin/settings", { headers: token ? { Authorization: `Bearer ${token}` } : undefined });
        if (res.ok) {
          const data = await res.json();
          setForm((f) => ({ ...f, ...(data || {}) }));
        }
      } catch (e) {
        // ignore
      }
    };
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("http://localhost:5000/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: token ? `Bearer ${token}` : "" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        toast.success("Settings saved");
        // redirect to home after saving as requested
        navigate("/");
      } else {
        toast.error("Failed to save settings");
      }
    } catch (err) {
      toast.error("Network error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto px-4 py-8 max-w-3xl">
        <Card>
          <CardHeader>
            <CardTitle>Admin Settings</CardTitle>
            <CardDescription>Configure platform defaults and thresholds</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <Label>Platform Name</Label>
                <Input value={form.platformName} onChange={(e) => setForm({ ...form, platformName: e.target.value })} />
              </div>

              <div>
                <Label>Eligibility Threshold (%)</Label>
                <Input value={form.eligibilityThreshold} type="number" min={0} max={100} onChange={(e) => setForm({ ...form, eligibilityThreshold: e.target.value })} />
              </div>

              <div>
                <Label>Default Subjects (comma separated)</Label>
                <Input value={form.defaultSubjects} onChange={(e) => setForm({ ...form, defaultSubjects: e.target.value })} />
              </div>

              <div>
                <Label>CSV Default Headers</Label>
                <Input value={form.csvDefaults} onChange={(e) => setForm({ ...form, csvDefaults: e.target.value })} />
                <p className="text-sm text-muted-foreground mt-1">Example: id,name,email</p>
              </div>

              <div className="flex gap-2">
                <Button type="submit" disabled={loading}>{loading ? "Saving..." : "Save & Return Home"}</Button>
                <Button variant="outline" onClick={() => navigate(-1)}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default AdminSettings;
