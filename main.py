from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.api.v1.wallets import router as wallets_router
from app.api.v1.operations import router as operations_router
from app.api.v1.users import router as users_router
from app.database import Base, engine

app = FastAPI()
frontend_dir = Path(__file__).parent / "frontend"

app.include_router(wallets_router, prefix='/api/v1', tags=['wallet'])
app.include_router(operations_router, prefix='/api/v1', tags=['operations'])
app.include_router(users_router, prefix='/api/v1', tags=['users'])
app.mount("/static", StaticFiles(directory=frontend_dir), name="static")


@app.get("/", include_in_schema=False)
def frontend():
    return FileResponse(frontend_dir / "index.html")

Base.metadata.create_all(bind=engine)
