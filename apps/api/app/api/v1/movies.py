from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.core.enums import MovieStatus
from app.integrations.movies import MovieListQuery
from app.schemas.movies import (
    ApiErrorResponse,
    GenreListResponseSchema,
    MovieDetailSchema,
    MovieListResponseSchema,
)
from app.services.movie_service import MovieService, get_movie_service

router = APIRouter(tags=["movies"])


@router.get(
    "/movies",
    response_model=MovieListResponseSchema,
    summary="List or search movies from the configured catalog provider",
)
async def list_movies(
    service: Annotated[MovieService, Depends(get_movie_service)],
    status: Annotated[MovieStatus | None, Query()] = None,
    q: Annotated[str | None, Query(max_length=100)] = None,
    language: Annotated[str | None, Query(max_length=64)] = None,
    genre: Annotated[str | None, Query(max_length=80)] = None,
    city: Annotated[str | None, Query(max_length=80)] = None,
    page: Annotated[int, Query(ge=1, le=500)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 20,
) -> MovieListResponseSchema:
    query = MovieListQuery(
        status=status,
        query=q,
        language=language,
        genre=genre,
        city=city,
        page=page,
        page_size=page_size,
    )
    return await service.list_movies(query)


@router.get(
    "/movies/{slug}",
    response_model=MovieDetailSchema,
    responses={
        400: {"model": ApiErrorResponse},
        404: {"model": ApiErrorResponse},
    },
    summary="Retrieve full movie details, cast, crew, and media by canonical slug",
)
async def get_movie_by_slug(
    slug: str,
    service: Annotated[MovieService, Depends(get_movie_service)],
) -> MovieDetailSchema:
    return await service.get_movie_by_slug(slug)


@router.get(
    "/genres",
    response_model=GenreListResponseSchema,
    summary="List available movie genres",
)
async def list_genres(
    service: Annotated[MovieService, Depends(get_movie_service)],
) -> GenreListResponseSchema:
    return await service.list_genres()
