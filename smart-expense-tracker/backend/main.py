from fastapi import FastAPI
from models.expense import Expense
from database import engine, Base
from contextlib import asynccontextmanager
from models import user, expense , budget 
from routers import expenses, auth , budget
from fastapi.middleware.cors import CORSMiddleware 

@asynccontextmanager
async def lifespan(app: FastAPI):
    # runs on STARTUP
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    
    yield  # ← app runs here
    
    # runs on SHUTDOWN (after yield)
    await engine.dispose()

# 2. (Removed the duplicate initialization)
app = FastAPI(title="Smart Expense Tracker", lifespan=lifespan)

# --- 3. ADDED THE CORS BOUNCER ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"], # Allows Vite/React to connect
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    
)
# ---------------------------------
app.include_router(auth.router, prefix="/auth", tags=["auth"])
app.include_router(expenses.router, prefix="/expenses", tags=["expenses"])
app.include_router(budget.router,   prefix="/budget",   tags=["budget"]) 

@app.get("/")
async def root():
    return {"message": "API is alive"}