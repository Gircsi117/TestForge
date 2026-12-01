# TestForge

Gilián Erik szakdolgozata - Tanulást segítő webalkalmazás

## Indítás (fejlesztés)

Az API és a frontend külön indul, mindkettő a saját mappájából.

```bash
# API + adatbázis (api/docker-compose.yml)
cd api
pnpm cli docker up        # docker compose up -d --build
pnpm cli docker logs      # API logok
pnpm cli db dev -d        # fejlesztői adatok (a konténerben)

# Frontend (frontend/docker-compose.yml), vagy helyben: pnpm dev
cd frontend
docker compose up -d --build
pnpm codegen              # GraphQL séma és típusok (futó API kell hozzá)
```

- API: http://localhost:3000 (GraphiQL: http://localhost:3000/graphiql)
- Frontend: http://localhost:5173

Fájlok:
https://drive.google.com/drive/folders/1mlSSuwOFQgvB8nH4rAFwFsJdOa0J2_K5?usp=sharing
