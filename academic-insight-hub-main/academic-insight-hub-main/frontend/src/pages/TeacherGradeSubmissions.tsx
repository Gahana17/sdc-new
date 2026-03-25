import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

interface Submission {
  id: string;
  student_id: string;
  student_name?: string;
  student_email?: string;
  file_url?: string;
  marks?: number | null;
  feedback?: string | null;
  submitted_at?: string;
}

const TeacherGradeSubmissions = () => {
  const { id: assignmentId } = useParams();
  const navigate = useNavigate();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    if (!assignmentId) return;
    fetchSubmissions(assignmentId);
  }, [assignmentId]);

  const fetchSubmissions = async (aid: string) => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`http://localhost:5000/api/assignments/${aid}/submissions`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (res.ok) {
        const data = await res.json();
        setSubmissions(data || []);
      } else {
        toast.error("Failed to load submissions");
      }
    } catch (err) {
      toast.error("Network error");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveGrade = async (submissionId: string, marks: number | null, feedback: string | null) => {
    if (!assignmentId) return;
    setSavingId(submissionId);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`http://localhost:5000/api/assignments/${assignmentId}/submissions/${submissionId}/grade`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: token ? `Bearer ${token}` : "" },
        body: JSON.stringify({ marks, feedback }),
      });
      if (res.ok) {
        toast.success("Grade updated");
        fetchSubmissions(assignmentId);
      } else {
        toast.error("Failed to save grade");
      }
    } catch (err) {
      toast.error("Network error");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto px-4 py-8 max-w-5xl">
        <Card>
          <CardHeader>
            <CardTitle>Submissions for Assignment</CardTitle>
            <CardDescription>Review student submissions and assign marks & feedback.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading && <div className="text-sm text-muted-foreground">Loading submissions...</div>}

            {submissions.length === 0 && !loading && (
              <div className="text-muted-foreground">No submissions found.</div>
            )}

            <div className="space-y-4">
              {submissions.map((s) => (
                <div key={s.id} className="p-4 border rounded-md flex justify-between items-start gap-4">
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-lg font-semibold">{s.student_name || s.student_id}</h3>
                        <p className="text-sm text-muted-foreground">{s.student_email}</p>
                        <p className="text-sm mt-1 text-muted-foreground">Submitted: {s.submitted_at || "-"}</p>
                      </div>
                      <div className="flex gap-2">
                        {s.file_url && (
                          <a href={s.file_url} target="_blank" rel="noreferrer">
                            <Button variant="outline">Download</Button>
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="grid md:grid-cols-3 gap-3 mt-3">
                      <div>
                        <Label>Marks</Label>
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          defaultValue={s.marks !== null && s.marks !== undefined ? String(s.marks) : ""}
                          onBlur={(e) => {
                            const v = e.currentTarget.value;
                            const marks = v === "" ? null : Number(v);
                            handleSaveGrade(s.id, marks, s.feedback || null);
                          }}
                        />
                      </div>

                      <div className="md:col-span-2">
                        <Label>Feedback</Label>
                        <Input
                          defaultValue={s.feedback || ""}
                          onBlur={(e) => {
                            const fb = e.currentTarget.value || null;
                            // save marks unchanged (pass current marks)
                            handleSaveGrade(s.id, s.marks ?? null, fb);
                          }}
                        />
                      </div>
                    </div>

                    <div className="mt-3 text-sm text-muted-foreground">Current Marks: {s.marks ?? "-"}</div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="mt-4">
          <Button variant="outline" onClick={() => navigate(-1)}>
            Back
          </Button>
        </div>
      </main>
    </div>
  );
};

export default TeacherGradeSubmissions;
