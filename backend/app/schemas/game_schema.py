from pydantic import BaseModel


class GameSummary(BaseModel):
    id: str
    slug: str
    title: str
    subtitle: str
    studio: str
    genre: str
    version: str
    status: str
    thumbnail: str
