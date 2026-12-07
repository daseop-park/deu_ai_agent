"""Start the combined local web and API demo with python3 src/api/serve.py."""

from pathlib import Path

import uvicorn

from campus_api import create_app
from campus_demo import demo_answer as answer

WEB = Path(__file__).resolve().parents[1] / "web"
# Keep the existing answer(question) integration point for /api/search.
app = create_app(web_root=WEB, answer_provider=lambda question: answer(question))

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=48732)
