import os
from app import create_app
from app.extensions import db
from app.models.city import City

app = create_app(os.getenv("FLASK_ENV", "production"))

# Auto-initialize tables and demo seed data on fresh cloud deployments
with app.app_context():
    db.create_all()
    if not City.query.first():
        try:
            from seed import seed_database
            seed_database()
        except Exception as exc:
            print(f"[wsgi] Auto-seed notice: {exc}")
