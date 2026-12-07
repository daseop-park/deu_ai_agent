"""Start the campus API with python3 src/api/serve.py."""

import os

import uvicorn

from campus_api import create_app
from campus_demo import demo_answer as answer

# Keep the existing answer(question) integration point for /api/search.
app = create_app(allow_demo=True, answer_provider=lambda question: answer(question))

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=int(os.environ.get("PORT", "8000")))
