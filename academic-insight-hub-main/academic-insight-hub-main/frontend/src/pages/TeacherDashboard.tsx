import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { LogOut, Save } from "lucide-react";

interface TeacherUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface Student {
  id: string;
  name: string;
  email: string;
}

interface AssignmentInfo {
  id: number;
  title: string;
  subject: string;
  due_date?: string;
  total_marks?: number;
}

const TeacherDashboard = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<TeacherUser | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<string>("");
  const defaultSubjects = ["Mathematics", "Physics", "Chemistry", "English", "Computer Science"];
  const [subjects] = useState<string[]>(defaultSubjects);

  const [formData, setFormData] = useState({
    // overall fields (kept for backward compatibility)
    assignments_completed: "",
    study_hours: "",
    internal_marks: "",
  });

  const [subjectsAttendance, setSubjectsAttendance] = useState<Record<string, string>>(() => {
    const obj: Record<string, string> = {};
    defaultSubjects.forEach((s) => (obj[s] = ""));
    return obj;
  });
  const [loading, setLoading] = useState(false);
  const [activePanel, setActivePanel] = useState<string>("update");

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userData = localStorage.getItem("user");

    if (!token || !userData) {
      navigate("/login");
      return;
    }

    const parsedUser = JSON.parse(userData) as TeacherUser;
    if (parsedUser.role !== "teacher") {
      toast.error("Access denied");
      navigate("/login");
      return;
    }

    setUser(parsedUser);
    fetchStudents(token);
  }, [navigate]);

  const fetchStudents = async (token: string) => {
    try {
      const response = await fetch("http://localhost:5000/api/students", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const data: Student[] = await response.json();
        setStudents(data);
      }
    } catch (error) {
      toast.error("Failed to load students");
    }
  };

  const fetchStudentData = async (studentId: string) => {
    const token = localStorage.getItem("token");
    try {
      const response = await fetch(`http://localhost:5000/api/students/${studentId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setFormData({
          assignments_completed: data.assignments_completed?.toString() || "",
          study_hours: data.study_hours?.toString() || "",
          internal_marks: data.internal_marks?.toString() || "",
        });

        // populate per-subject attendance if present
        if (data.subjects_attendance) {
          setSubjectsAttendance((prev) => ({ ...prev, ...data.subjects_attendance }));
        }
      }
    } catch (error) {
      toast.error("Failed to load student data");
    }
  };

  const handleStudentSelect = (studentId: string) => {
    setSelectedStudent(studentId);
    fetchStudentData(studentId);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) {
      toast.error("Please select a student");
      return;
    }

    setLoading(true);
    const token = localStorage.getItem("token");

    try {
      const response = await fetch(`http://localhost:5000/api/students/${selectedStudent}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          // send per-subject attendance map
          subjects_attendance: Object.fromEntries(
            Object.entries(subjectsAttendance).map(([k, v]) => [k, parseFloat(v || "0")])
          ),
          assignments_completed: parseInt(formData.assignments_completed || "0"),
          study_hours: parseFloat(formData.study_hours || "0"),
          internal_marks: parseFloat(formData.internal_marks || "0"),
        }),
      });

      if (response.ok) {
        toast.success("Student data updated successfully!");
      } else {
        toast.error("Failed to update student data");
      }
    } catch (error) {
      toast.error("Connection error");
    } finally {
      setLoading(false);
    }
  };

  // CSV import preview and bulk
  const [bulkPreview, setBulkPreview] = useState<Record<string, string>[]>([]);
  const [teacherAssignments, setTeacherAssignments] = useState<AssignmentInfo[]>([]);

  useEffect(() => {
    if (!user) return;
    const token = localStorage.getItem("token");
    if (token) {
      fetch("http://localhost:5000/api/assignments", {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((r) => r.ok ? r.json() : Promise.resolve([]))
        .then((data) => setTeacherAssignments(data || []))
        .catch(() => {
          /* ignore */
        });
    }
  }, [user]);

  const handleCSVFile = (f: File | null) => {
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      const txt = String(reader.result || "");
      const lines = txt.split(/\r?\n/).filter(Boolean);
      if (lines.length === 0) return;
      const headers = lines[0].split(",").map((h) => h.trim());
      const rows = lines.slice(1).map((line) => {
        const cols = line.split(",").map((c) => c.trim());
        const obj: Record<string, string> = {};
        headers.forEach((h, i) => {
          obj[h] = cols[i] || "";
        });
        return obj;
      });
      setBulkPreview(rows);
    };
    reader.readAsText(f);
  };

  const confirmBulkImport = async () => {
    if (bulkPreview.length === 0) {
      toast.error("No CSV data to import");
      return;
    }
    const token = localStorage.getItem("token");
    try {
      const res = await fetch("http://localhost:5000/api/students/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ students: bulkPreview }),
      });
      if (res.ok) {
        toast.success("Imported successfully");
        fetchStudents(token || "");
        setBulkPreview([]);
      } else {
        toast.error("Import failed");
      }
    } catch (err) {
      toast.error("Network error");
    }
  };

  const computeEligibility = () => {
    // compute average attendance across subjects
    const vals = Object.values(subjectsAttendance).map((v) => parseFloat(v || "0"));
    if (vals.length === 0) return { avg: 0, eligible: false };
    const sum = vals.reduce((a, b) => a + b, 0);
    const avg = sum / vals.length;
    const eligible = avg >= 75; // threshold
    return { avg, eligible };
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card shadow-soft">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold">Teacher Dashboard</h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">Welcome, {user?.name}</span>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-3xl">
        <div className="mb-6">
          <div className="flex gap-2 flex-wrap">
            <Button variant={activePanel === "update" ? undefined : "outline"} onClick={() => setActivePanel("update")}>Update Student</Button>
            <Button variant={activePanel === "bulk" ? undefined : "outline"} onClick={() => setActivePanel("bulk")}>Bulk Import</Button>
            <Button variant={activePanel === "assignments" ? undefined : "outline"} onClick={() => setActivePanel("assignments")}>Assignments</Button>
            <Button variant={activePanel === "grading" ? undefined : "outline"} onClick={() => setActivePanel("grading")}>Grading</Button>
          </div>
        </div>

        {activePanel === "update" && (
          <Card className="shadow-glow">
          <CardHeader>
            <CardTitle>Update Student Data</CardTitle>
            <CardDescription>
              Select a student and update their academic information to affect ML predictions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="student">Select Student</Label>
                <Select value={selectedStudent} onValueChange={handleStudentSelect}>
                  <SelectTrigger id="student">
                    <SelectValue placeholder="Choose a student" />
                  </SelectTrigger>
                  <SelectContent>
                    {students.map((student) => (
                      <SelectItem key={student.id} value={student.id}>
                        {student.name} ({student.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {selectedStudent && (
                <>
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-lg font-semibold">Per-subject Attendance</h3>
                      <p className="text-sm text-muted-foreground">Enter attendance percentage per subject.</p>
                      <div className="grid md:grid-cols-2 gap-4 mt-3">
                        {subjects.map((sub) => (
                          <div key={sub} className="space-y-2">
                            <Label htmlFor={`att_${sub}`}>{sub}</Label>
                            <Input
                              id={`att_${sub}`}
                              type="number"
                              min="0"
                              max="100"
                              step="0.1"
                              value={subjectsAttendance[sub]}
                              onChange={(e) =>
                                setSubjectsAttendance((s) => ({ ...s, [sub]: e.target.value }))
                              }
                            />
                          </div>
                        ))}
                      </div>

                      <div className="mt-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-muted-foreground">Overall Attendance Average:</p>
                            <p className="text-2xl font-bold">
                              {computeEligibility().avg.toFixed(1)}% • {computeEligibility().eligible ? "Eligible" : "Not Eligible"}
                            </p>
                          </div>
                          <div>
                            <Button size="sm" variant="outline" onClick={() => {
                              // quick fill from overall average if needed
                              const avg = computeEligibility().avg.toFixed(1);
                              toast(`Avg: ${avg}%`);
                            }}>
                              Check Eligibility
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="assignments">Assignments Completed</Label>
                        <Input
                          id="assignments"
                          type="number"
                          min="0"
                          value={formData.assignments_completed}
                          onChange={(e) => setFormData({ ...formData, assignments_completed: e.target.value })}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="study_hours">Study Hours</Label>
                        <Input
                          id="study_hours"
                          type="number"
                          min="0"
                          step="0.1"
                          value={formData.study_hours}
                          onChange={(e) => setFormData({ ...formData, study_hours: e.target.value })}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="marks">Internal Marks (out of 100)</Label>
                        <Input
                          id="marks"
                          type="number"
                          min="0"
                          max="100"
                          step="0.1"
                          value={formData.internal_marks}
                          onChange={(e) => setFormData({ ...formData, internal_marks: e.target.value })}
                        />
                      </div>
                    </div>

                    <Button type="submit" className="w-full" disabled={loading}>
                      <Save className="w-4 h-4 mr-2" />
                      {loading ? "Updating..." : "Update Student Data"}
                    </Button>
                  </div>
                </>
              )}
            </form>
          </CardContent>
        </Card>
        )}

        {activePanel === "bulk" && (
          <div className="mt-6 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Bulk Student Import (CSV)</CardTitle>
                <CardDescription>Upload a CSV with student details (headers: id,name,email or custom fields).</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <Input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={(e) => handleCSVFile(e.target.files?.[0] || null)}
                  />

                  {bulkPreview.length > 0 && (
                    <div>
                      <div className="mb-2 text-sm text-muted-foreground">Preview ({bulkPreview.length} rows)</div>
                      <div className="overflow-auto max-h-40 border rounded">
                        <table className="min-w-full text-sm">
                          <thead className="bg-muted">
                            <tr>
                              {Object.keys(bulkPreview[0]).map((h) => (
                                <th key={h} className="px-2 py-1 text-left">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {bulkPreview.slice(0, 10).map((r, i) => (
                              <tr key={i} className="border-t">
                                {Object.values(r).map((v, j) => (
                                  <td key={j} className="px-2 py-1">{typeof v === "object" ? JSON.stringify(v) : String(v)}</td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <div className="mt-3 flex gap-2">
                        <Button onClick={confirmBulkImport}>Confirm Import</Button>
                        <Button variant="outline" onClick={() => setBulkPreview([])}>
                          Clear
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activePanel === "assignments" && (
          <div className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Assignments</CardTitle>
                <CardDescription>Manage assignments and view student submissions.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-3 mb-4">
                  <Link to="/teacher/assignments/add">
                    <Button>Create Assignment</Button>
                  </Link>
                  <Link to="/assignments">
                    <Button variant="outline">View Assignments (Student)</Button>
                  </Link>
                </div>

                {teacherAssignments.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No assignments found yet.</p>
                ) : (
                  <div className="space-y-3">
                    {teacherAssignments.map((assignment) => (
                      <div key={assignment.id} className="p-3 border rounded-lg flex items-center justify-between">
                        <div>
                          <p className="font-medium">{assignment.title}</p>
                          <p className="text-xs text-muted-foreground">{assignment.subject}</p>
                        </div>
                        <Link to={`/teacher/assignments/${assignment.id}/submissions`}>
                          <Button size="sm">Grade Submissions</Button>
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {activePanel === "grading" && (
          <div className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Grading</CardTitle>
                <CardDescription>Open the grading view for a specific assignment.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-3">
                  <Link to="/teacher/assignments/add">
                    <Button>Create Assignment</Button>
                  </Link>
                  <Link to="/assignments">
                    <Button variant="outline">Go to Assignments List</Button>
                  </Link>
                  <p className="text-sm text-muted-foreground">To grade submissions, open an assignment and click the "Grade" link next to it.</p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
};

export default TeacherDashboard;
