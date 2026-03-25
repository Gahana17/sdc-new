#!/bin/bash
echo "Starting Academic Insight Hub..."
echo

echo "Starting Backend Server..."
cd backend
../.venv/bin/activate  # On Unix/Linux/Mac
python app.py &
BACKEND_PID=$!

cd ..
echo "Backend started (PID: $BACKEND_PID)"

sleep 3

echo "Starting Frontend Server..."
cd frontend
npm run dev &
FRONTEND_PID=$!

cd ..
echo "Frontend started (PID: $FRONTEND_PID)"

echo
echo "Both servers are running!"
echo "Backend: http://localhost:5000"
echo "Frontend: http://localhost:5173 (or next available port)"
echo
echo "Press Ctrl+C to stop both servers"

# Wait for Ctrl+C
trap "echo 'Stopping servers...'; kill $BACKEND_PID $FRONTEND_PID; exit" INT
wait