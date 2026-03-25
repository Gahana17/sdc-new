# Academic Performance Predictor - Backend

Flask backend with Machine Learning integration for predicting student academic performance.

## Features

- RESTful API with JWT authentication
- Role-based access control (Student, Teacher, Admin)
- Machine Learning predictions using scikit-learn
- SQLite database for development
- CORS enabled for frontend integration

## Setup Instructions

### Prerequisites
- Python 3.8 or higher
- pip (Python package manager)

### Installation

1. Navigate to the backend directory:
```bash
cd backend
```

2. Create a virtual environment (recommended):
```bash
python -m venv venv
```

3. Activate the virtual environment:
- Windows:
```bash
venv\Scripts\activate
```
- macOS/Linux:
```bash
source venv/bin/activate
```

4. Install required packages:
```bash
pip install -r requirements.txt
```

### Running the Server

```bash
python app.py
```

The server will start at `http://localhost:5000`

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user

### Users (Admin only)
- `GET /api/users` - Get all users

### Students
- `GET /api/students` - Get all students (Teacher/Admin)
- `GET /api/students/<id>` - Get student data
- `PUT /api/students/<id>` - Update student data (Teacher/Admin)

### Predictions
- `POST /api/predict` - Generate prediction

## Machine Learning Model

The system uses a Random Forest Classifier trained on:
- Attendance percentage (0-100%)
- Assignments completed (count)
- Study hours (total hours)
- Internal marks (0-100)

Output:
- Predicted Grade (A, B, C, D, F)
- Predicted Score (0-100)

The model is automatically created and saved on first run. It uses synthetic training data that correlates academic inputs with performance grades.

## Database Schema

### Users Table
- id (Primary Key)
- name
- email (Unique)
- password (Hashed)
- role (student/teacher/admin)

### StudentData Table
- id (Primary Key)
- student_id (Foreign Key to Users)
- attendance
- assignments_completed
- study_hours
- internal_marks
- predicted_grade
- predicted_score

## Security

- Passwords are hashed using Werkzeug security
- JWT tokens for authentication
- Role-based access control
- CORS configured for frontend integration

## Production Considerations

Before deploying to production:

1. Change the SECRET_KEY in app.py
2. Use a production database (PostgreSQL, MySQL)
3. Enable HTTPS
4. Set proper CORS origins
5. Add rate limiting
6. Implement logging
7. Add input validation
8. Use environment variables for sensitive data

## Testing

You can test the API using tools like:
- Postman
- cURL
- Thunder Client (VS Code extension)

Example login request:
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"student@example.com","password":"password123"}'
```

## Troubleshooting

1. **Port already in use**: Change the port in app.py or kill the process using port 5000
2. **Module not found**: Ensure virtual environment is activated and dependencies are installed
3. **Database errors**: Delete `academic_predictor.db` and restart the server to recreate
