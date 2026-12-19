from fastapi import APIRouter

from app.api.v1.auditoriums import router as auditoriums_router
from app.api.v1.cities import router as cities_router
from app.api.v1.health import router as health_router
from app.api.v1.movies import router as movies_router
from app.api.v1.venues import router as venues_router

api_v1_router = APIRouter()
api_v1_router.include_router(health_router)
api_v1_router.include_router(movies_router)
api_v1_router.include_router(cities_router)
api_v1_router.include_router(venues_router)
api_v1_router.include_router(auditoriums_router)
