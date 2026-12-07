from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import declarative_base
from sqlalchemy.engine import make_url
from app.config import settings
import os

os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
os.makedirs(os.path.join(settings.UPLOAD_DIR, "prescriptions"), exist_ok=True)
os.makedirs(os.path.join(settings.UPLOAD_DIR, "records"), exist_ok=True)

# Convert the database URL to the SQLAlchemy asyncpg driver when using PostgreSQL.
database_url = make_url(settings.DATABASE_URL)

if database_url.drivername in ("postgres", "postgresql"):
    database_url = database_url.set(drivername="postgresql+asyncpg")

# asyncpg uses its own SSL setting instead of libpq's sslmode parameter.
query = {
    key: value
    for key, value in database_url.query.items()
    if key not in ("sslmode", "channel_binding")
}
database_url = database_url.set(query=query)

connect_args = {}
if database_url.drivername == "postgresql+asyncpg":
    connect_args["ssl"] = "require"

engine = create_async_engine(
    database_url,
    echo=False,
    future=True,
    connect_args=connect_args
)

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autoflush=False
)

Base = declarative_base()

async def get_db():
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()
