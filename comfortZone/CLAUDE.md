# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

ComfortZone is a Go web application that provides a social platform with user authentication, photo gallery, and comment board features. The application uses the MVC architecture pattern with Gorilla Mux for routing and serves static HTML/CSS/JS frontend files.

## Tech Stack

- **Backend**: Go 1.12+ with Gorilla Mux router and Negroni middleware
- **Database**: MySQL 5.7 with GORM ORM
- **Cache**: Redis with go-redis client
- **Frontend**: Static HTML/CSS/JavaScript files (served from `/static` directory)
- **Image Processing**: WebP conversion support
- **Deployment**: Docker with docker-compose setup

## Build and Development Commands

### Local Development
```bash
# Set GOPROXY for Chinese users (already configured in Dockerfile)
export GOPROXY=https://goproxy.cn

# Install dependencies
go mod tidy

# Build and run locally
go install
./comfortZone
```

### Docker Development
```bash
# Build and run all services (app, MySQL, Redis)
docker-compose up --build

# Application runs on port 80 (mapped to container port 8080)
# Static files are mounted from ../static directory
```

## Project Structure

```
comfortZone/
├── main.go                 # Application entry point
├── go.mod/go.sum          # Go module dependencies
├── controller/            # HTTP handlers and page rendering
│   ├── pages.go          # Serves static HTML pages
│   ├── board.go          # Comment board functionality
│   ├── gallery.go        # Photo gallery operations
│   ├── system.go         # Authentication and user management
│   └── upload.go         # File upload handling
├── model/                # Data models and database operations
│   ├── structures.go     # Data structures (UserInfo, Comment)
│   ├── curdMysql.go      # MySQL CRUD operations
│   ├── curdRedis.go      # Redis cache operations
│   ├── init.go           # Database initialization
│   └── gallery.go        # Gallery-specific models
├── router/               # URL routing configuration
│   └── router.go         # Route definitions and middleware setup
├── lib/                  # Utility libraries
│   └── parseReq.go       # Request parsing utilities
└── static/               # Frontend assets (mounted externally)
    ├── login.html        # Login/registration page
    ├── index.html        # Main dashboard
    ├── gallery.html      # Photo gallery view
    └── passwordChange.html # Password change form
```

## Key Architecture Points

### MVC Pattern
- **Models** (`model/`): Handle data persistence, database operations with MySQL/Redis
- **Views** (`static/`): Static HTML files served to client
- **Controllers** (`controller/`): HTTP request handlers, business logic, auth checks

### Authentication Flow
- Session-based authentication using Redis for session storage
- `checkAuthed()` middleware function protects sensitive routes
- Login/register endpoints at `/api/signInCheck` and `/api/register`

### Core Features
1. **User Management**: Registration, login, password changes
2. **Photo Gallery**: Upload (jpeg, gif, png, webp), display, WebP conversion
3. **Comment Board**: Real-time comment posting and retrieval
4. **File Upload**: Multi-file support with format validation

### Database Schema
- `UserInfo` table: User accounts with username/password
- Photo metadata stored in MySQL, files saved to `PublicPhotoes/` directory
- Comments stored with timestamps and user associations

## Development Notes

- Application serves on port 8080 in container, port 80 externally
- Static files directory is mounted as volume in docker-compose
- MySQL database named `comfort_zone` with utf8mb4 charset
- Redis used for session management and caching
- Image processing includes WebP conversion for optimization
- Frontend uses Chrome/Firefox for compatibility (noted in README)