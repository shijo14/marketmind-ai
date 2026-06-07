import os
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse
from database import engine, Base
import models

# Import Routers
from routes.auth import router as auth_router
from routes.market import router as market_router
from routes.watchlist import router as watchlist_router
from routes.portfolio import router as portfolio_router
from routes.backtest import router as backtest_router
from routes.ai import router as ai_router
from routes.alerts import router as alerts_router
from services.scheduler import scheduler, setup_jobs

# Initialize database tables on startup
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="MarketMind AI API",
    description="Backend API engine for Stock and Crypto trend analytics, indicator computing, sentiment scoring and backtesting.",
    version="1.0.0"
)

@app.on_event("startup")
def startup_event():
    setup_jobs()
    scheduler.start()

@app.on_event("shutdown")
def shutdown_event():
    scheduler.shutdown()

# CORS configuration
origins = [
    "http://localhost:5173", # Vite dev server
    "http://localhost:8000", # Native host
    "http://127.0.0.1:5173",
    "http://127.0.0.1:8000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount API Routers
app.include_router(auth_router)
app.include_router(market_router)
app.include_router(watchlist_router)
app.include_router(portfolio_router)
app.include_router(backtest_router)
app.include_router(ai_router)
app.include_router(alerts_router)

# --- Serving Frontend Static Files in Production ---
frontend_dist_path = os.path.join(os.path.dirname(__file__), "..", "frontend", "dist")

if os.path.exists(frontend_dist_path):
    # Mount asset directory
    app.mount("/assets", StaticFiles(directory=os.path.join(frontend_dist_path, "assets")), name="static_assets")
    
    # Catch-all route to serve the built index.html for React Router
    @app.get("/{catchall:path}")
    async def serve_react_app(request: Request, catchall: str):
        # Exclude API endpoints from catch-all redirection
        if catchall.startswith("api/") or catchall.startswith("docs") or catchall.startswith("redoc") or catchall.startswith("openapi.json"):
            return JSONResponse(status_code=404, content={"detail": "Not Found"})
            
        index_file = os.path.join(frontend_dist_path, "index.html")
        if os.path.exists(index_file):
            return FileResponse(index_file)
        return JSONResponse(content={"detail": "React index.html not found"}, status_code=404)
else:
    @app.get("/")
    def read_root():
        return {
            "message": "MarketMind AI API is active. Go to /docs to view Swagger documentation.",
            "mode": "Development (API Only)"
        }
