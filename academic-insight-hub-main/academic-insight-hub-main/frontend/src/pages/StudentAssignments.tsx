import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

interface Assignment {
  id: string;
  title: string;
  description?: string;
  subject?: string;
  due_date?: string;
  total_marks?: number;
  mySubmission?: {
    id?: string;
    marks?: number | null;
    feedback?: string | null;
    file_url?: string | null;
    submitted_at?: string | null;
  } | null;
}

const StudentAssignments = () => {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<Record<string, File | null>>({});

  useEffect(() => {
    fetchAssignments();
  }, []);

  const fetchAssignments = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("http://localhost:5000/api/assignments", {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (res.ok) {
        const data: Assignment[] = await res.json();
        // fetch student's submission for each assignment
        const enhanced = await Promise.all(
          (data || []).map(async (a: Assignment) => {
            try {
              const r = await fetch(`http://localhost:5000/api/assignments/${a.id}/my-submission`, {
                headers: token ? { Authorization: `Bearer ${token}` } : undefined,
              });
              if (r.ok) {
                const s = await r.json();
                return { ...a, mySubmission: s };
              }
            } catch (e) {
              // ignore per-assignment errors
            }
            return { ...a, mySubmission: null };
          })
        );
        setAssignments(enhanced || []);
      }
    } catch (err) {
      toast.error("Failed to load assignments");
    }
  };

  const handleFileChange = (assignmentId: string, file: File | null) => {
    setSelectedFiles((s) => ({ ...s, [assignmentId]: file }));
  };

  const handleSubmit = async (assignmentId: string) => {
    const file = selectedFiles[assignmentId];
    if (!file) {
      toast.error("Please choose a file to upload");
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const form = new FormData();
      form.append("file", file);

      const res = await fetch(`http://localhost:5000/api/assignments/${assignmentId}/submit`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: form,
      });

      if (res.ok) {
        toast.success("Assignment submitted successfully!");
        fetchAssignments(); // Refresh to show submission
        setSelectedFiles((s) => ({ ...s, [assignmentId]: null }));
      } else {
        const error = await res.text();
        toast.error("Failed to submit assignment: " + error);
      }
    } catch (err) {
      toast.error("Network error");
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <Card>
          <CardHeader>
            <CardTitle>Assignments</CardTitle>
            <CardDescription>View open assignments and upload your submissions here.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {assignments.length === 0 && <div className="text-muted-foreground">No assignments found.</div>}

              {assignments.map((a) => (
                <div key={a.id} className="p-4 border rounded-md">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-lg font-semibold">{a.title}</h3>
                      <p className="text-sm text-muted-foreground">{a.subject} • Due: {a.due_date || "-"}</p>
                      <p className="mt-2 text-sm">{a.description}</p>
                    </div>
                    <div className="w-64">
                      <Label>Upload Submission</Label>
                      <Input
                        type="file"
                        onChange={(e) => handleFileChange(a.id, e.target.files?.[0] || null)}
                      />
                      <Button className="mt-2" onClick={() => handleSubmit(a.id)}>
                        Upload
                      </Button>
                      {a.mySubmission && (
                        <div className="mt-2 text-sm text-muted-foreground">
                          <div>Marks: {a.mySubmission.marks ?? "-"}</div>
                          <div>Feedback: {a.mySubmission.feedback ?? "-"}</div>
                          {a.mySubmission.file_url && (
                            <a href={a.mySubmission.file_url} target="_blank" rel="noreferrer" className="text-sm underline">
                              Download your submission
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default StudentAssignments;
