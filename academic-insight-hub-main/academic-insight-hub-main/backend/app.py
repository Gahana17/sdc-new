"""Backend Flask API for Academic Insight Hub."""
# pylint: disable=too-few-public-methods,broad-exception-caught,missing-function-docstring,unused-argument

import datetime
import json
import os
import pickle
import warnings
from functools import wraps
from typing import Optional

from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import check_password_hash, generate_password_hash
import jwt
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import StandardScaler

app = Flask(__name__)
CORS(app)

# Configuration
app.config["SECRET_KEY"] = "your-secret-key-change-in-production"
app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///academic_predictor.db"
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

db = SQLAlchemy(app)

@app.route('/')
def home():
    return jsonify({"message": "Academic Insight Hub Backend API is running", "status": "ok"})

# Database Models

class User(db.Model):
    """Database model for platform users."""

    __tablename__ = 'user'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), nullable=False)  # student, teacher, admin

    def __init__(self, name: str, email: str, password: str, role: str):
        self.name = name
        self.email = email
        self.password = password
        self.role = role


class StudentData(db.Model):
    """Database model for student academic data."""

    id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    attendance = db.Column(db.Float, default=0.0)
    subjects_attendance = db.Column(db.Text)  # JSON string for per-subject attendance
    assignments_completed = db.Column(db.Integer, default=0)
    study_hours = db.Column(db.Float, default=0.0)
    internal_marks = db.Column(db.Float, default=0.0)
    predicted_grade = db.Column(db.String(5))
    predicted_score = db.Column(db.Float)


class Assignment(db.Model):
    """Database model for assignments."""

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)
    subject = db.Column(db.String(100), nullable=False)
    due_date = db.Column(db.DateTime)
    total_marks = db.Column(db.Float, default=100.0)
    attachment_path = db.Column(db.String(500))
    created_by = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.datetime.utcnow)

    def __init__(self, title: str, description: str, subject: str, due_date: datetime.datetime, total_marks: float, created_by: int, attachment_path: Optional[str] = None):
        self.title = title
        self.description = description
        self.subject = subject
        self.due_date = due_date
        self.total_marks = total_marks
        self.created_by = created_by
        self.attachment_path = attachment_path


class Submission(db.Model):
    """Database model for assignment submissions."""

    id = db.Column(db.Integer, primary_key=True)
    assignment_id = db.Column(db.Integer, db.ForeignKey("assignment.id"), nullable=False)
    student_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    file_path = db.Column(db.String(500))
    marks = db.Column(db.Float)
    feedback = db.Column(db.Text)
    submitted_at = db.Column(db.DateTime, default=datetime.datetime.utcnow)

    def __init__(self, assignment_id: int, student_id: int, file_path: Optional[str] = None):
        self.assignment_id = assignment_id
        self.student_id = student_id
        self.file_path = file_path


# Initialize ML Model

class AcademicPredictor:
    """Model for predicting academic performance."""

    def __init__(self):
        self.model: Optional[RandomForestClassifier] = None
        self.scaler: Optional[StandardScaler] = None
        self.load_or_create_model()

    def load_or_create_model(self):
        """Load existing model or create and train a new one"""
        model_path = "../ml_model.pkl"
        scaler_path = "../scaler.pkl"

        if os.path.exists(model_path) and os.path.exists(scaler_path):
            with open(model_path, "rb") as f:
                self.model = pickle.load(f)
            with open(scaler_path, "rb") as f:
                self.scaler = pickle.load(f)
        else:
            # Create and train a simple model with synthetic data
            self.model = RandomForestClassifier(n_estimators=100, random_state=42)
            self.scaler = StandardScaler()

            # Generate synthetic training data
            np.random.seed(42)
            n_samples = 1000

            # Features: attendance, assignments, study_hours, internal_marks
            x_train = np.random.rand(n_samples, 4)
            x_train[:, 0] *= 100  # attendance (0-100%)
            x_train[:, 1] *= 30  # assignments (0-30)
            x_train[:, 2] *= 100  # study_hours (0-100)
            x_train[:, 3] *= 100  # internal_marks (0-100)

            # Generate labels based on weighted average
            scores = (
                x_train[:, 0] * 0.2
                + x_train[:, 1] * 1.5
                + x_train[:, 2] * 0.4
                + x_train[:, 3] * 0.4
            )

            # Convert to grades (A, B, C, D, F)
            y_train = np.where(
                scores >= 85,
                "A",
                np.where(
                    scores >= 70,
                    "B",
                    np.where(scores >= 55, "C", np.where(scores >= 40, "D", "F")),
                ),
            )

            # Train the model
            x_scaled = self.scaler.fit_transform(x_train)
            self.model.fit(x_scaled, y_train)

            # Save the model
            with open(model_path, "wb") as f:
                pickle.dump(self.model, f)
            with open(scaler_path, "wb") as f:
                pickle.dump(self.scaler, f)

    def predict(self, attendance, assignments, study_hours, internal_marks):
        """Predict academic performance"""
        if self.scaler is None or self.model is None:
            raise RuntimeError("Model/scaler not initialized")

        features = np.array([[attendance, assignments, study_hours, internal_marks]])
        features_scaled = self.scaler.transform(features)

        grade = self.model.predict(features_scaled)[0]

        # Calculate predicted score
        score = (
            attendance * 0.2
            + assignments * 1.5
            + study_hours * 0.4
            + internal_marks * 0.4
        )

        return grade, min(score, 100.0)


predictor = AcademicPredictor()


# Authentication Decorator
def token_required(f):
    """Ensure requests include valid JWT token."""

    @wraps(f)
    def decorated(*args, **kwargs):
        token = request.headers.get("Authorization")

        if not token:
            return jsonify({"message": "Token is missing"}), 401

        try:
            if token.startswith("Bearer "):
                token = token[7:]
            data = jwt.decode(token, app.config["SECRET_KEY"], algorithms=["HS256"])
            current_user = User.query.get(data["user_id"])
        except (jwt.PyJWTError, TypeError, ValueError) as exception:
            return jsonify({"message": "Token is invalid", "error": str(exception)}), 401

        return f(current_user, *args, **kwargs)

    return decorated


def role_required(role):
    """Require a role for endpoint access."""

    def decorator(f):
        @wraps(f)
        def decorated_function(current_user, *args, **kwargs):
            if current_user.role not in (role, "admin"):
                return jsonify({"message": "Access denied"}), 403
            return f(current_user, *args, **kwargs)

        return decorated_function

    return decorator


# Routes
@app.route("/api/auth/register", methods=["POST"])
def register():
    data = request.get_json()

    if not data:
        return jsonify({"message": "No data provided"}), 400

    required_fields = ["name", "email", "password", "role"]
    for field in required_fields:
        if field not in data:
            return jsonify({"message": f"Missing required field: {field}"}), 400

    if User.query.filter_by(email=data["email"]).first():
        return jsonify({"message": "Email already registered"}), 400

    hashed_password = generate_password_hash(data["password"])

    new_user = User(
        name=data["name"],
        email=data["email"],
        password=hashed_password,
        role=data["role"],
    )  # type: ignore[call-arg]

    db.session.add(new_user)
    db.session.commit()

    # Create student data record if role is student
    if data["role"] == "student":
        student_data = StudentData(student_id=new_user.id)  # type: ignore[call-arg]
        db.session.add(student_data)
        db.session.commit()

    return jsonify({"message": "Registration successful"}), 201


@app.route("/api/auth/login", methods=["POST"])
def login():
    data = request.get_json()

    if not data or "email" not in data or "password" not in data:
        return jsonify({"message": "Email and password are required"}), 400

    user = User.query.filter_by(email=data["email"]).first()

    if not user or not check_password_hash(user.password, data["password"]):
        return jsonify({"message": "Invalid credentials"}), 401

    token = jwt.encode(
        {
            "user_id": user.id,
            "exp": datetime.datetime.utcnow() + datetime.timedelta(hours=24),
        },
        app.config["SECRET_KEY"],
        algorithm="HS256",
    )

    return (
        jsonify(
            {
                "token": token,
                "user": {
                    "id": user.id,
                    "name": user.name,
                    "email": user.email,
                    "role": user.role,
                },
            }
        ),
        200,
    )


@app.route("/api/users", methods=["GET"])
@token_required
@role_required("admin")
def get_users(current_user):
    users = User.query.all()
    return (
        jsonify(
            [
                {"id": u.id, "name": u.name, "email": u.email, "role": u.role}
                for u in users
            ]
        ),
        200,
    )


@app.route("/api/students", methods=["GET"])
@token_required
def get_students(current_user):
    if current_user.role not in ["teacher", "admin"]:
        return jsonify({"message": "Access denied"}), 403

    students = User.query.filter_by(role="student").all()
    return (
        jsonify([{"id": s.id, "name": s.name, "email": s.email} for s in students]),
        200,
    )


@app.route("/api/students/<int:student_id>", methods=["GET"])
@token_required
def get_student_data(current_user, student_id):
    # Students can only view their own data
    if current_user.role == "student" and current_user.id != student_id:
        return jsonify({"message": "Access denied"}), 403

    student_data = StudentData.query.filter_by(student_id=student_id).first()

    if not student_data:
        return jsonify({"message": "Student data not found"}), 404

    return (
        jsonify(
            {
                "attendance": student_data.attendance,
                "subjects_attendance": json.loads(student_data.subjects_attendance) if student_data.subjects_attendance else {},
                "assignments_completed": student_data.assignments_completed,
                "study_hours": student_data.study_hours,
                "internal_marks": student_data.internal_marks,
                "predicted_grade": student_data.predicted_grade,
                "predicted_score": student_data.predicted_score,
            }
        ),
        200,
    )


@app.route("/api/students/<int:student_id>", methods=["PUT"])
@token_required
@role_required("teacher")
def update_student_data(current_user, student_id):
    data = request.get_json()

    student_data = StudentData.query.filter_by(student_id=student_id).first()

    if not student_data:
        # Create new record if doesn't exist
        student_data = StudentData(student_id=student_id)  # type: ignore[call-arg]
        db.session.add(student_data)

    # Update per-subject attendance
    if "subjects_attendance" in data:
        student_data.subjects_attendance = json.dumps(data["subjects_attendance"])
        # Calculate overall attendance as average of subject attendances
        attendances = [float(v) for v in data["subjects_attendance"].values() if v]
        student_data.attendance = sum(attendances) / len(attendances) if attendances else 0.0
    else:
        student_data.attendance = data.get("attendance", student_data.attendance)

    # Update other fields
    student_data.assignments_completed = data.get("assignments_completed", student_data.assignments_completed)
    student_data.study_hours = data.get("study_hours", student_data.study_hours)
    student_data.internal_marks = data.get("internal_marks", student_data.internal_marks)

    # Generate prediction
    grade, score = predictor.predict(
        student_data.attendance,
        student_data.assignments_completed,
        student_data.study_hours,
        student_data.internal_marks,
    )

    student_data.predicted_grade = grade
    student_data.predicted_score = score

    db.session.commit()

    return (
        jsonify(
            {
                "message": "Student data updated successfully",
                "predicted_grade": grade,
                "predicted_score": score,
            }
        ),
        200,
    )


@app.route("/api/predict", methods=["POST"])
@token_required
def predict_performance(current_user):
    data = request.get_json()

    if not data:
        return jsonify({"message": "No data provided"}), 400

    required_fields = ["attendance", "assignments_completed", "study_hours", "internal_marks"]
    for field in required_fields:
        if field not in data:
            return jsonify({"message": f"Missing required field: {field}"}), 400

    grade, score = predictor.predict(
        data["attendance"],
        data["assignments_completed"],
        data["study_hours"],
        data["internal_marks"],
    )

    return jsonify({"predicted_grade": grade, "predicted_score": score}), 200


# Assignment Routes

@app.route("/api/assignments", methods=["GET"])
@token_required
def get_assignments(current_user):
    assignments = Assignment.query.all()
    return jsonify([{
        "id": a.id,
        "title": a.title,
        "subject": a.subject,
        "due_date": a.due_date.isoformat() if a.due_date else None,
        "total_marks": a.total_marks,
        "created_by": a.created_by
    } for a in assignments]), 200


@app.route("/api/assignments", methods=["POST"])
@token_required
@role_required("teacher")
def create_assignment(current_user):
    title = request.form.get("title")
    description = request.form.get("description")
    subject = request.form.get("subject")
    due_date_str = request.form.get("due_date")
    total_marks = float(request.form.get("total_marks", 100))

    if not title or not subject:
        return jsonify({"message": "Title and subject are required"}), 400

    due_date = None
    if due_date_str:
        try:
            due_date = datetime.datetime.fromisoformat(due_date_str)
        except ValueError:
            return jsonify({"message": "Invalid due date format"}), 400

    # Handle file upload
    attachment_path = None
    if "attachment" in request.files:
        file = request.files["attachment"]
        if file.filename:
            filename = f"assignment_{datetime.datetime.now().timestamp()}_{file.filename}"
            filepath = os.path.join("uploads", "assignments", filename)
            os.makedirs(os.path.dirname(filepath), exist_ok=True)
            file.save(filepath)
            attachment_path = filepath

    assignment = Assignment(
        title=title,
        description=description,
        subject=subject,
        due_date=due_date,
        total_marks=total_marks,
        created_by=current_user.id,
        attachment_path=attachment_path
    )
    db.session.add(assignment)
    db.session.commit()

    return jsonify({"message": "Assignment created", "id": assignment.id}), 201


@app.route("/api/assignments/<int:assignment_id>/submissions", methods=["GET"])
@token_required
@role_required("teacher")
def get_submissions(current_user, assignment_id):
    submissions = Submission.query.filter_by(assignment_id=assignment_id).all()
    result = []
    for s in submissions:
        student = User.query.get(s.student_id)
        result.append({
            "id": s.id,
            "student_id": s.student_id,
            "student_name": student.name if student else "Unknown",
            "student_email": student.email if student else "Unknown",
            "file_url": f"http://localhost:5000/uploads/{s.file_path}" if s.file_path else None,
            "marks": s.marks,
            "feedback": s.feedback,
            "submitted_at": s.submitted_at.isoformat() if s.submitted_at else None
        })
    return jsonify(result), 200


@app.route("/api/assignments/<int:assignment_id>/submit", methods=["POST"])
@token_required
def submit_assignment(current_user, assignment_id):
    if current_user.role != "student":
        return jsonify({"message": "Only students can submit assignments"}), 403

    # Check if assignment exists
    assignment = Assignment.query.get(assignment_id)
    if not assignment:
        return jsonify({"message": "Assignment not found"}), 404

    # Check if already submitted
    existing = Submission.query.filter_by(assignment_id=assignment_id, student_id=current_user.id).first()
    if existing:
        return jsonify({"message": "Assignment already submitted"}), 400

    # Handle file upload
    file_path = None
    if "file" in request.files:
        file = request.files["file"]
        if file.filename:
            filename = f"submission_{assignment_id}_{current_user.id}_{datetime.datetime.now().timestamp()}_{file.filename}"
            filepath = os.path.join("uploads", "submissions", filename)
            os.makedirs(os.path.dirname(filepath), exist_ok=True)
            file.save(filepath)
            file_path = filepath

    submission = Submission(assignment_id=assignment_id, student_id=current_user.id, file_path=file_path)
    db.session.add(submission)
    db.session.commit()

    return jsonify({"message": "Assignment submitted successfully"}), 201


@app.route("/api/assignments/<int:assignment_id>/submissions/<int:submission_id>/grade", methods=["POST"])
@token_required
@role_required("teacher")
def grade_submission(current_user, assignment_id, submission_id):
    data = request.get_json()
    marks = data.get("marks")
    feedback = data.get("feedback")

    submission = Submission.query.get(submission_id)
    if not submission or submission.assignment_id != assignment_id:
        return jsonify({"message": "Submission not found"}), 404

    submission.marks = marks
    submission.feedback = feedback
    db.session.commit()

    return jsonify({"message": "Grade updated successfully"}), 200


@app.route("/api/students/bulk", methods=["POST"])
@token_required
@role_required("teacher")
def bulk_import_students(current_user):
    data = request.get_json()
    students = data.get("students", [])

    imported_count = 0
    for student_data in students:
        # Check if user exists by email
        email = student_data.get("email")
        if not email:
            continue

        user = User.query.filter_by(email=email).first()
        if not user:
            # Create new user
            user = User(
                name=student_data.get("name", email),
                email=email,
                password=generate_password_hash("defaultpassword"),  # Should be changed later
                role="student"
            )
            db.session.add(user)
            db.session.flush()  # Get the ID

            # Create student data
            student_data_record = StudentData(student_id=user.id)
            db.session.add(student_data_record)

        imported_count += 1

    db.session.commit()
    return jsonify({"message": f"Imported {imported_count} students"}), 200


@app.route("/api/assignments/<int:assignment_id>/my-submission", methods=["GET"])
@token_required
def get_my_submission(current_user, assignment_id):
    if current_user.role != "student":
        return jsonify({"message": "Only students can view their submissions"}), 403

    submission = Submission.query.filter_by(assignment_id=assignment_id, student_id=current_user.id).first()
    if not submission:
        return jsonify(null), 200

    return jsonify({
        "id": submission.id,
        "marks": submission.marks,
        "feedback": submission.feedback,
        "file_url": f"http://localhost:5000/uploads/{submission.file_path}" if submission.file_path else None,
        "submitted_at": submission.submitted_at.isoformat() if submission.submitted_at else None
    }), 200


@app.route("/uploads/<path:filename>")
@token_required
def serve_file(current_user, filename):
    return send_from_directory("uploads", filename)


# Initialize database
with app.app_context():
    db.create_all()

if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
