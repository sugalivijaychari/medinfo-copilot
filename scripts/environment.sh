# Sourced by the scripts in the project root: where this machine keeps the environment's Python.
# A virtual environment puts it in Scripts/ on Windows and in bin/ everywhere else.
if [ -d backend/.venv/Scripts ]; then
  PYTHON="backend/.venv/Scripts/python.exe"
else
  PYTHON="backend/.venv/bin/python"
fi
