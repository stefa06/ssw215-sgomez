import os

from openai import OpenAI, OpenAIError
from pydantic import ValidationError

from schemas import ProjectIdeaResponse


class AIConfigurationError(Exception):
    pass


class AIProviderError(Exception):
    pass


def generate_project_idea(idea):
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        raise AIConfigurationError(
            "AI project generation is unavailable because OPENAI_API_KEY is not configured."
        )

    client = OpenAI(api_key=api_key, timeout=30.0)
    try:
        response = client.responses.parse(
            model=os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
            input=[
                {
                    "role": "system",
                    "content": (
                        "Turn the user's idea into a concise software project proposal. "
                        "Return a project title, description, category, and comma-separated "
                        "suggested technologies. Do not invent personal details."
                    ),
                },
                {"role": "user", "content": idea},
            ],
            text_format=ProjectIdeaResponse,
        )
    except (OpenAIError, ValidationError) as error:
        raise AIProviderError(
            "The AI provider could not generate valid project details."
        ) from error

    if response.output_parsed is None:
        raise AIProviderError("The AI provider returned no structured project details.")

    try:
        return ProjectIdeaResponse.parse_obj(response.output_parsed)
    except ValidationError as error:
        raise AIProviderError(
            "The AI provider returned invalid structured project details."
        ) from error
