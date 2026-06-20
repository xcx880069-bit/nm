# HOXBOX API Documentation

## Base URL
\`https://api.hoxbox.app/api/v1\`

## Authentication

All endpoints require Bearer token:
\`\`\`
Authorization: Bearer <token>
\`\`\`

## Endpoints

### Auth
- POST /auth/sign-up - Register new user
- POST /auth/sign-in - Login
- POST /auth/refresh - Refresh token
- POST /auth/logout - Logout

### Series
- GET /series - List all series
- GET /series/:id - Get series details
- POST /series - Create series (admin)
- PUT /series/:id - Update series (admin)
- DELETE /series/:id - Delete series (admin)

### Episodes
- GET /episodes/:seriesId - Get episodes
- GET /episodes/:id/stream - Get stream URL

### Users
- GET /users/me - Get current user
- PUT /users/me - Update profile

## Rate Limiting
- 30 requests/minute for API
- 5 requests/15 minutes for auth
- 3 requests/hour for OTP

## Error Responses

\`\`\`json
{
  "statusCode": 400,
  "message": "Error description",
  "error": "Bad Request"
}
\`\`\`
