import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { LogOut, BookOpen, CheckCircle, Target, FileText, TrendingUp } from "lucide-react";

interface StudentData {
  attendance: number;
  assignments_completed: number;
  study_hours: number;
  internal_marks: number;
  predicted_grade?: string;
  predicted_score?: number;
}

interface StudentUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

const StudentDashboard = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<StudentUser | null>(null);
  const [data, setData] = useState<StudentData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userData = localStorage.getItem("user");

    if (!token || !userData) {
      navigate("/login");
      return;
    }

    const parsedUser = JSON.parse(userData) as StudentUser;
    if (parsedUser.role !== "student") {
      toast.error("Access denied");
      navigate("/login");
      return;
    }

    setUser(parsedUser);
    fetchStudentData(token, parsedUser.id);
  }, [navigate]);

  const fetchStudentData = async (token: string, studentId: string) => {
    try {
      const response = await fetch(`http://localhost:5000/api/students/${studentId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const studentData = await response.json();
        setData(studentData);
      } else {
        toast.error("Failed to load student data");
      }
    } catch (error) {
      toast.error("Connection error");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card shadow-soft">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold">Student Dashboard</h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">Welcome, {user?.name}</span>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="shadow-soft">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-success" />
                Attendance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{data?.attendance || 0}%</div>
              <Progress value={data?.attendance || 0} className="mt-2" />
            </CardContent>
          </Card>

          <Card className="shadow-soft">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-primary" />
                Assignments
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{data?.assignments_completed || 0}</div>
              <p className="text-xs text-muted-foreground mt-2">Completed</p>
            </CardContent>
          </Card>

          <Card className="shadow-soft">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Target className="w-4 h-4 text-accent" />
                Study Hours
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{data?.study_hours || 0}h</div>
              <p className="text-xs text-muted-foreground mt-2">This semester</p>
            </CardContent>
          </Card>

          <Card className="shadow-soft">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <FileText className="w-4 h-4 text-warning" />
                Internal Marks
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{data?.internal_marks || 0}</div>
              <p className="text-xs text-muted-foreground mt-2">Out of 100</p>
            </CardContent>
          </Card>
        </div>

        <Card className="shadow-glow bg-gradient-primary text-primary-foreground">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-2xl">
              <TrendingUp className="w-6 h-6" />
              Predicted Academic Performance
            </CardTitle>
            <CardDescription className="text-primary-foreground/80">
              Based on AI analysis of your current academic metrics
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data?.predicted_grade ? (
              <div className="space-y-4">
                <div>
                  <p className="text-sm opacity-80 mb-1">Predicted Grade</p>
                  <p className="text-5xl font-bold">{data.predicted_grade}</p>
                </div>
                {data.predicted_score && (
                  <div>
                    <p className="text-sm opacity-80 mb-1">Predicted Score</p>
                    <p className="text-3xl font-semibold">{data.predicted_score.toFixed(1)}%</p>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-lg">
                Prediction will be available once your teacher updates your academic data.
              </p>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default StudentDashboard;
