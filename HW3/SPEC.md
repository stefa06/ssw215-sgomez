# SPEC: Personal Developer Project Showcase – Sprint 3

## 1. Purpose and Scope
- Build a single-page personal developer portfolio for showcasing the owner's software projects.
- Use Flask, Flask-SQLAlchemy, SQLite, HTML, CSS, JavaScript, and a Generative AI service.
- Use a modern, elegant, minimalist design with cream, blush pink, and dusty rose colors.
- The homepage MUST include a welcome section, About Me section, Skills section, Selected Projects section, AI Project Assistant, and footer.
- Keep the project-creation form intended for the portfolio owner. Do not add a login system or complicated dashboard.
- Include three planned project ideas:
  - StudySpace – Student Planner.
  - DreamQuest – Adventure Video Game.
  - DailyBloom – Productivity Mobile App.
- Clearly identify planned, in-progress, and completed projects.
- Do not add public likes, upvotes, like counts, or trending badges.
- Preserve the existing Sprint 2 functionality while expanding the application with project editing, deletion, and AI assistance.

## 2. Data and Persistence
- All project records MUST be stored in a SQLite database managed by Flask-SQLAlchemy.
- The database, not a JSON file or hardcoded Python list, MUST be the source of truth for projects.
- The database MUST be created using `db.create_all()` inside an application context when the server starts.
- Preserve the existing Author model and its relationship with Project records.
- Each project MUST have:
  - An integer primary key.
  - A non-empty title.
  - A description.
  - Technologies.
  - A category.
  - A GitHub URL (optional for planned projects that do not yet have a repository).
  - A project status (Planned, In Progress, or Completed).
  - An associated author.
- Project data MUST remain available after the server restarts.
- If seed data is used, it MUST be inserted only when the projects table is empty.
- Seed data MUST contain meaningful project entries rather than the original lab placeholder projects.
- The application MUST validate submitted project information before saving it.
- Invalid data MUST receive an appropriate client error response without crashing the server.
- Successfully created projects MUST be saved to SQLite and returned as JSON with status code 201.

## 3. Application Structure
- `app.py` MUST create the Flask application and configure Flask-SQLAlchemy to use SQLite.
- The portfolio page MUST be rendered from `templates/index.html`.
- CSS and JavaScript MUST be served from the `static/` directory and linked using Flask's `url_for('static', filename=...)`.
- All page styling MUST be in the external stylesheet.
- All page JavaScript MUST be in the external JavaScript file.
- The project list shown on the page MUST come from a database query.
- Keep backend functionality separate from frontend presentation where practical.
- Add `ai_service.py` for communication with the AI provider.
- Add `schemas.py` for Pydantic DTO definitions.

## 4. Homepage and Project Cards
- The homepage MUST follow the selected cream-and-pink design.
- The page MUST include:
  - Header and navigation.
  - Welcome section with an introduction.
  - About Me section.
  - Skills section.
  - Selected Projects section.
  - AI Project Assistant section.
  - Footer.
- The navigation MUST include Home, Projects, and About.
- The projects section MUST display one card for each project in the database.
- Each card MUST show:
  - Project title.
  - Short description.
  - Technologies.
  - Project category.
  - Project status.
  - GitHub link when available.
- Each project card MUST have a consistent, attractive cream-and-pink design.
- The layout MUST adapt to narrow screens without horizontal overflow.

## 5. Save Project Interaction
- Every project card MUST contain a Save Project button with a heart icon.
- Clicking the heart MUST toggle the card between saved and unsaved states without reloading the page.
- The heart MUST appear filled pink when saved and empty when unsaved.
- The button's accessible label and `aria-pressed` attribute MUST reflect its current state.
- The page MUST display a saved-project count.
- The saved-project count MUST update whenever a project's saved state changes.
- Saved state is a page interaction and MUST NOT be represented as likes or upvotes.
- Preserve the original Sprint 2 save functionality.

## 6. More Details Interaction
- Every project card MUST contain a More Details button.
- Clicking it MUST expand additional project information.
- Clicking again MUST collapse the information without reloading the page.
- The button's `aria-expanded` attribute MUST update correctly.
- The button MUST identify the details section it controls using `aria-controls`.
- Expanded information MUST include the project's description, technologies, category, status, and GitHub URL when available.

## 7. Search and Project Management
- The projects section MUST provide a text search control with an associated label.
- Search MUST update visible project cards as the user types without a page reload.
- The page MUST display a search result count or status, including when no projects match.
- The owner MUST be able to add, edit, and delete projects.
- Editing a project MUST update its existing database record instead of creating a duplicate.
- Deleting a project MUST remove the selected record from SQLite.
- The application MUST provide confirmation before deleting a project.
- All project modifications MUST be validated by the Flask backend.
- Successful changes MUST update the frontend without requiring a manual page reload.
- Appropriate success and error messages MUST be displayed.

## 8. Add Project Form and AI Assistance
- The page MUST provide an Add Project form for the portfolio owner.
- The form MUST collect:
  - Title.
  - Description.
  - Technologies.
  - Category.
  - GitHub URL, when available.
  - Project status.
- The form MUST remain separate from the project-card layout.
- Valid submissions MUST save projects through Flask to SQLite.
- The application MUST display a visible success or error message.

### AI Project Description Generator
- Implement exactly ONE focused AI endpoint, such as `POST /api/ai/process`.
- The endpoint MUST accept a user's raw project idea.
- The backend MUST send the idea through exactly one structured, single-turn AI interaction.
- The AI MUST generate:
  - Project title.
  - Project description.
  - Project category.
  - Suggested technologies.
- Use Pydantic `BaseModel` DTOs to validate the AI-generated response.
- Use structured output parsing or an equivalent supported structured-output mechanism.
- The AI response MUST be validated before it is returned to the frontend.
- The frontend MUST display the generated information in the project form for review and editing.
- AI-generated projects MUST NOT be saved automatically.
- The user MUST confirm the generated information before it is saved to SQLite.
- Do not implement a chatbot, multiple-turn AI conversation, or autonomous AI agent.

## 9. Security, Error Handling, and Configuration
- Store the OpenAI API key in a local `.env` file using `OPENAI_API_KEY=`.
- Use `python-dotenv` to load environment variables.
- The `.env` file MUST be excluded from Git using `.gitignore`.
- Include a `.env.example` file in the repository root containing `OPENAI_API_KEY=`.
- Never hardcode or commit a personal API key.
- Handle missing API keys gracefully.
- Handle AI network failures, timeouts, rate limits, and invalid responses.
- Return appropriate HTTP error codes, such as 502 for AI provider failures.
- Display understandable error messages on the frontend.
- The AI feature MUST show a loading state while processing.
- Disable the Generate button while a request is in progress to prevent accidental duplicate requests.
- Preserve existing database validation and defensive error handling.
- Do not load an external CSS framework or CDN.

## 10. Visual Design and Accessibility
- The visual design MUST be elegant, modern, minimalist, and consistently cream-and-pink themed.
- Use cream backgrounds, blush pink accents, dusty rose details, and dark brown text.
- Use elegant headings with clean, readable body typography.
- Keep the original selected homepage layout.
- Buttons, cards, forms, and navigation MUST have consistent styling.
- Interactive elements MUST be keyboard accessible.
- All buttons and controls MUST have accessible labels.
- Maintain visible keyboard focus states.
- Preserve the required ARIA attributes for saved projects and expandable details.
- Maintain responsive behavior across desktop and mobile screens.

## 11. Version Control and Git Discipline
- Track all Sprint 3 application changes using Git.
- Use incremental commits for meaningful implementation steps.
- Commit AI integration files, Pydantic schemas, backend routes, and frontend updates.
- Use descriptive imperative commit messages.
- Never commit `.env`, `.venv`, or other private configuration files.
- Keep the original HW2 and lab folders unchanged.

## 12. Acceptance Checklist

### Existing Sprint 2 Requirements
- [ ] Flask starts successfully.
- [ ] SQLite database is created or connected successfully.
- [ ] Author and Project relationships remain functional.
- [ ] Project data persists after server restarts.
- [ ] Project creation works.
- [ ] Invalid project submissions are handled safely.
- [ ] Save Project heart toggles correctly.
- [ ] Saved-project count updates automatically.
- [ ] More Details expands and collapses correctly.
- [ ] Search filters project cards without reloading the page.

### Sprint 3 Improvements
- [ ] Homepage follows the selected cream-and-pink design.
- [ ] Meaningful project seed entries replace the original lab placeholders.
- [ ] StudySpace, DreamQuest, and DailyBloom are represented as planned projects.
- [ ] Projects can be edited.
- [ ] Projects can be deleted with confirmation.
- [ ] Pydantic DTO schemas are implemented.
- [ ] Exactly one focused structured AI endpoint is implemented.
- [ ] AI returns validated structured project information.
- [ ] AI-generated information appears in the project form for review.
- [ ] Users confirm before saving AI-generated projects.
- [ ] AI loading states are displayed.
- [ ] AI errors are handled gracefully.
- [ ] `.env` is excluded from Git.
- [ ] `.env.example` is included.
- [ ] Git history contains meaningful incremental commits.
- [ ] No public likes, upvotes, like counts, or trending badges appear in the application.