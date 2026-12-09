import json
from pathlib import Path
from urllib.parse import urlsplit

from dotenv import load_dotenv
from flask import Flask, jsonify, render_template, request, send_from_directory
from flask_sqlalchemy import SQLAlchemy
from pydantic import ValidationError
from sqlalchemy import inspect, text
from sqlalchemy.exc import IntegrityError

from ai_service import AIConfigurationError, AIProviderError, generate_project_idea
from schemas import ProjectIdeaRequest


load_dotenv()
app = Flask(__name__)
base_dir = Path(__file__).resolve().parent
instance_dir = base_dir / "instance"
instance_dir.mkdir(parents=True, exist_ok=True)
app.config["SQLALCHEMY_DATABASE_URI"] = (
    f"sqlite:///{(instance_dir / 'portfolio.db').as_posix()}"
)
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

db = SQLAlchemy(app)


class Author(db.Model):
    __tablename__ = "authors"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(80), nullable=False)

    projects = db.relationship("Project", backref="author", lazy=True)



class Project(db.Model):
    __tablename__ = "projects"

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(120), nullable=False, unique=True)
    description = db.Column(db.String(255), nullable=False, default="")
    technologies = db.Column(db.String(255), nullable=False, default="")
    category = db.Column(db.String(80), nullable=False, default="")
    github_url = db.Column(db.String(255), nullable=False, default="")
    status = db.Column(db.String(30), nullable=False, default="Planned")
    source = db.Column(db.String(20), nullable=False, default="manual")
    _legacy_likes = db.Column("likes", db.Integer, nullable=False, default=0)

    author_id = db.Column(
        db.Integer,
        db.ForeignKey("authors.id"),
        nullable=False,
    )

    def to_dict(self):
        return {
            "id": self.id,
            "title": self.title,
            "description": self.description,
            "technologies": self.technologies,
            "category": self.category,
            "github_url": self.github_url,
            "status": self.status,
            "author_id": self.author_id,
            "author_name": self.author.name if self.author else None,
            "source": self.source,
            "status": self.status,
        }


def ensure_default_author():
    author = Author.query.filter_by(name="Stefania Gomez").first()
    if author is not None:
        return author

    author = Author(name="Stefania Gomez")
    db.session.add(author)
    db.session.commit()
    return author


def ensure_schema():
    db.create_all()

    if "projects" in inspect(db.engine).get_table_names():
        columns = {
            column["name"]
            for column in inspect(db.engine).get_columns("projects")
        }

        if "author_id" not in columns:
            db.session.execute(
                text("ALTER TABLE projects ADD COLUMN author_id INTEGER")
            )

            author = ensure_default_author()

            db.session.execute(
                text(
                    "UPDATE projects SET author_id = :author_id "
                    "WHERE author_id IS NULL"
                ),
                {"author_id": author.id},
            )
            db.session.commit()

        new_columns = {
            "technologies": "VARCHAR(255) NOT NULL DEFAULT ''",
            "github_url": "VARCHAR(255) NOT NULL DEFAULT ''",
            "category": "VARCHAR(80) NOT NULL DEFAULT ''",
            "status": "VARCHAR(30) NOT NULL DEFAULT 'Planned'",
            "source": "VARCHAR(20) NOT NULL DEFAULT 'manual'",
        }

        for column_name, column_type in new_columns.items():
            if column_name not in columns:
                db.session.execute(
                    text(
                        f"ALTER TABLE projects ADD COLUMN "
                        f"{column_name} {column_type}"
                    )
                )

        db.session.commit()

    if Author.query.first() is None:
        ensure_default_author()

    projects_missing_author = Project.query.filter(
        Project.author_id.is_(None)
    ).all()

    if projects_missing_author:
        default_author = ensure_default_author()

        for project in projects_missing_author:
            project.author_id = default_author.id

        db.session.commit()

    if "likes" in columns:
        migrate_legacy_projects()


def migrate_legacy_projects():
    legacy_projects = {
        "make video games",
        "make websites",
        "build mobile apps",
        "Test project",
    }
    projects = Project.query.all()

    if {project.title for project in projects} != legacy_projects:
        return

    seed_path = Path(__file__).resolve().parent / "projects_seed.json"
    with seed_path.open(encoding="utf-8") as seed_file:
        seed_projects = json.load(seed_file)

    by_title = {project.title: project for project in projects}
    for legacy_title, project_data in zip(
        ("make video games", "make websites", "build mobile apps"),
        seed_projects,
    ):
        project = by_title[legacy_title]
        for field_name in (
            "title",
            "description",
            "technologies",
            "category",
            "github_url",
            "status",
        ):
            setattr(project, field_name, project_data.get(field_name, ""))

    db.session.delete(by_title["Test project"])
    db.session.commit()


def init_seed_data():
    if Project.query.first() is not None:
        return

    author = ensure_default_author()

    seed_path = Path(__file__).resolve().parent / "projects_seed.json"
    with seed_path.open(encoding="utf-8") as seed_file:
        seed_projects = json.load(seed_file)

    for project_data in seed_projects:
        project = Project(
            title=project_data["title"],
            description=project_data.get("description", ""),
            technologies=project_data.get("technologies", ""),
            category=project_data.get("category", ""),
            github_url=project_data.get("github_url", ""),
            status=project_data.get("status", "Planned"),
            author_id=author.id,
        )
        db.session.add(project)

    db.session.commit()

with app.app_context():
    Path(app.instance_path).mkdir(parents=True, exist_ok=True)
    ensure_schema()
    init_seed_data()


def validate_project_data(data):
    if not isinstance(data, dict):
        raise ValueError("Project data must be a JSON object.")

    field_limits = {
        "title": 120,
        "description": 255,
        "technologies": 255,
        "category": 80,
        "github_url": 255,
        "status": 30,
        "source": 20,
    }
    project_data = {}

    for field_name, max_length in field_limits.items():
        if field_name == "github_url" and field_name not in data:
            continue
        if field_name == "source" and field_name not in data:
            continue
        value = data.get(field_name, "")
        if field_name == "github_url" and value is None:
            value = ""
        if not isinstance(value, str):
            raise ValueError(f"{field_name} must be text.")

        value = value.strip()
        if field_name != "github_url" and not value:
            raise ValueError(f"A non-empty {field_name} is required.")
        if len(value) > max_length:
            raise ValueError(
                f"{field_name} must be {max_length} characters or fewer."
            )
        project_data[field_name] = value

    if project_data["status"] not in {"Planned", "In Progress", "Completed"}:
        raise ValueError("Invalid project status.")
    if "source" in project_data and project_data["source"] not in {"manual", "ai"}:
        raise ValueError("source must be 'manual' or 'ai'.")

    if project_data.get("github_url"):
        try:
            github_url = urlsplit(project_data["github_url"])
            valid_github_url = (
                github_url.scheme == "https"
                and github_url.hostname == "github.com"
                and bool(github_url.path.strip("/"))
            )
        except ValueError:
            valid_github_url = False
        if not valid_github_url:
            raise ValueError("github_url must be a valid https://github.com/ URL.")

    return project_data


@app.get("/")
def index():
    projects = Project.query.order_by(Project.id).all()
    return render_template("index.html", projects=projects)


@app.get("/api/projects")
def list_projects():
    projects = Project.query.order_by(Project.id).all()
    return jsonify([project.to_dict() for project in projects]), 200


@app.post("/api/projects")
def create_project():
    data = request.get_json(silent=True)

    try:
        project_data = validate_project_data(data)
        project_data.setdefault("github_url", "")
        project_data.setdefault("source", "manual")
    except ValueError as error:
        return jsonify(error=str(error)), 400

    author = ensure_default_author()

    project = Project(
        **project_data,
        author_id=author.id,
    )

    try:
        db.session.add(project)
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return jsonify(error="Project title already exists."), 400

    return jsonify(project.to_dict()), 201


@app.put("/api/projects/<int:project_id>")
def update_project(project_id):
    project = db.session.get(Project, project_id)
    if project is None:
        return jsonify(error="Project not found."), 404

    try:
        project_data = validate_project_data(request.get_json(silent=True))
    except ValueError as error:
        return jsonify(error=str(error)), 400

    for field_name, value in project_data.items():
        setattr(project, field_name, value)

    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return jsonify(error="Project title already exists."), 400

    return jsonify(project.to_dict()), 200


@app.delete("/api/projects/<int:project_id>")
def delete_project(project_id):
    project = db.session.get(Project, project_id)
    if project is None:
        return jsonify(error="Project not found."), 404

    db.session.delete(project)
    db.session.commit()
    return jsonify(message="Project deleted successfully."), 200


@app.post("/api/ai/process")
def process_project_idea():
    try:
        idea = ProjectIdeaRequest(**(request.get_json(silent=True) or {}))
    except (ValidationError, TypeError):
        return jsonify(error="Provide a project idea of 1 to 1000 characters."), 400

    try:
        generated = generate_project_idea(idea.idea)
    except AIConfigurationError as error:
        return jsonify(error=str(error)), 503
    except (AIProviderError, ValidationError) as error:
        return jsonify(error=str(error)), 502

    return jsonify(generated.dict()), 200


@app.get("/assets/<path:filename>")
def assets(filename):
    return send_from_directory(Path(app.static_folder) / "assets", filename)


if __name__ == "__main__":
    app.run(debug=True)
