import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DEPS = ROOT / ".pydeps"

if DEPS.exists():
    sys.path.insert(0, str(DEPS))

import uvicorn

if __name__ == "__main__":
    os.chdir(ROOT)
    uvicorn.run("main:app", host="127.0.0.1", port=8001)
