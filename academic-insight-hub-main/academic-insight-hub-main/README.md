# Academic Performance Predictor

A full-stack web application that leverages machine learning to predict student academic performance based on attendance, assignments, study hours, and internal marks.

## Project Structure

```
academic-insight-hub/
├── frontend/          # React frontend application
│   ├── src/          # Source code
│   ├── public/       # Static assets
│   ├── package.json  # Frontend dependencies
│   └── vite.config.ts # Vite configuration
├── backend/          # Flask backend API
│   ├── app.py        # Main Flask application
│   ├── requirements.txt # Python dependencies
│   └── admin_settings.json # Admin configuration
├── .venv/            # Python virtual environment
├── instance/         # SQLite database files
└── README.md         # This file
```

## Features

- **Role-Based Access Control**: Three user roles with distinct permissions
  - **Students**: View-only dashboard with personal academic data and ML predictions
  - **Teachers**: Update student academic data, affecting real-time predictions
  - **Admins**: User management and platform oversight

- **Machine Learning Integration**: Scikit-learn Random Forest model predicting grades (A-F) and scores
- **Real-Time Updates**: Predictions update immediately when teachers modify student data
- **Secure Authentication**: JWT-based authentication with role-based access control
- **Modern UI**: Beautiful, responsive design with Tailwind CSS and shadcn/ui components

## Tech Stack

### Frontend
- React 18 with TypeScript
- Vite for build tooling
- Tailwind CSS for styling
- shadcn/ui component library
- React Router for navigation
- Sonner for notifications

### Backend
- Flask (Python)
- SQLAlchemy ORM
- SQLite database (development)
- scikit-learn for ML predictions
- JWT authentication
- Flask-CORS for API integration

## Getting Started

### Prerequisites
- Node.js 18+ and npm
- Python 3.8+
- pip (Python package manager)

### Quick Start (Recommended)

1. **Setup Environment:**
```bash
# Create Python virtual environment
python -m venv .venv
.venv\Scripts\activate  # Windows
# .venv/bin/activate   # Unix/Linux/Mac

# Install backend dependencies
pip install -r backend/requirements.txt

# Install frontend dependencies
cd frontend && npm install && cd ..
```

2. **Run Both Servers:**
```bash
# Windows
run.bat

# Unix/Linux/Mac
chmod +x run.sh
./run.sh
```

The application will be available at:
- Frontend: http://localhost:8081
- Backend API: http://localhost:5000

### Manual Setup

#### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Create and activate virtual environment:
```bash
python -m venv ../.venv
../.venv/Scripts/activate  # On Windows
```

3. Install Python dependencies:
```bash
pip install -r requirements.txt
```

4. Start the Flask server:
```bash
python app.py
```
The backend will run on http://localhost:5000

#### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install Node.js dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

The frontend will be available at `http://localhost:8080`

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Create and activate a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. Install Python dependencies:
```bash
pip install -r requirements.txt
```

4. Start the Flask server:
```bash
python app.py
```

The backend API will be available at `http://localhost:5000`

## Default Test Accounts

After starting the backend, you can register new users with the following roles:
- Student
- Teacher
- Admin

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login

### Students
- `GET /api/students` - List all students (Teacher/Admin)
- `GET /api/students/<id>` - Get student data
- `PUT /api/students/<id>` - Update student data (Teacher/Admin)

### Admin
- `GET /api/users` - List all users (Admin only)

## ML Model

The prediction model uses:
- **Input Features**: Attendance %, Assignments completed, Study hours, Internal marks
- **Output**: Predicted grade (A-F) and predicted score (0-100)
- **Algorithm**: Random Forest Classifier
- **Training**: Synthetic data with realistic academic correlations

## Project Structure

```
├── backend/
│   ├── app.py              # Flask application and API routes
│   ├── requirements.txt    # Python dependencies
│   └── README.md          # Backend documentation
├── src/
│   ├── pages/
│   │   ├── Home.tsx
│   │   ├── Login.tsx
│   │   ├── Register.tsx
│   │   ├── StudentDashboard.tsx
│   │   ├── TeacherDashboard.tsx
│   │   └── AdminDashboard.tsx
│   ├── components/ui/     # Reusable UI components
│   ├── App.tsx            # Main app component
│   └── index.css          # Global styles and design system
└── README.md              # This file
```

## Security Features

- JWT token-based authentication
- Password hashing with Werkzeug
- Role-based access control at API level
- CORS configuration for API security
- Protected routes on frontend

## Design System

The application uses a professional academic theme:
- **Primary Color**: Deep blue (#1e40af) representing education and trust
- **Accent Color**: Emerald green for success states
- **Typography**: Clean, modern fonts
- **Shadows**: Soft shadows with glow effects for depth
- **Gradients**: Subtle gradients for visual interest

## Development

### Frontend Development
```bash
npm run dev
```

### Backend Development
```bash
cd backend
python app.py
```

## Production Deployment

### Frontend
```bash
npm run build
```

The build output will be in the `dist` directory.

### Backend
Before deploying to production:
1. Change SECRET_KEY in app.py
2. Use a production database (PostgreSQL/MySQL)
3. Enable HTTPS
4. Set proper CORS origins
5. Add rate limiting
6. Implement comprehensive logging

## License

This project is created for educational purposes.

## Support

For issues or questions, please open an issue in the repository.
