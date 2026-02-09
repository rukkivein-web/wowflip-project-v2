#!/bin/bash
echo "================================"
echo "WoW AH Tracker Server"
echo "================================"
echo ""
echo "Starting server at http://localhost:8000"
echo "Press Ctrl+C to stop the server"
echo ""
echo "Opening browser in 3 seconds..."
echo ""
sleep 3

# Tarayıcıyı aç
if command -v xdg-open > /dev/null; then
    xdg-open http://localhost:8000
elif command -v open > /dev/null; then
    open http://localhost:8000
fi

# Python server başlat
python3 -m http.server 8000
