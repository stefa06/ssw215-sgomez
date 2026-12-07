from pydantic import BaseModel, Field


class ProjectIdeaRequest(BaseModel):
    idea: str = Field(min_length=1, max_length=1000)


class ProjectIdeaResponse(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    description: str = Field(min_length=1, max_length=255)
    category: str = Field(min_length=1, max_length=80)
    technologies: str = Field(min_length=1, max_length=255)
