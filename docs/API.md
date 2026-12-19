# Shared API Contract

## 1. Common Standards

- Architecture: REST API
- Data format: JSON
- API prefix: /api
- Naming convention: camelCase
- Content-Type: application/json

## 2. Local Development

- Frontend: http://localhost:5173
- Backend: http://localhost:5000
- API Base URL: http://localhost:5000/api

## 3. Success Response

{
  "success": true,
  "message": "Operation successful",
  "data": {}
}

## 4. Error Response

{
  "success": false,
  "message": "Operation failed",
  "data": null
}

## 5. HTTP Status Codes

- 200: Success
- 201: Created
- 400: Invalid input
- 401: Unauthorized
- 403: Forbidden
- 404: Not found
- 500: Internal server error

## 6. Health Check

Method: GET
Endpoint: /api/health

Expected Response:

{
  "success": true,
  "message": "Backend is running",
  "data": null
}

## 7. Frontend Rules

- Use a centralized API service.
- Use VITE_API_BASE_URL.
- Handle loading, success and error states.
- Never hardcode credentials.
- Follow agreed request and response formats.

## 8. Backend Rules

- Configure CORS.
- Validate incoming requests.
- Use centralized error handling.
- Use environment variables.
- Test APIs before frontend integration.

## 9. Integration Rules

- Test APIs using Postman first.
- Integrate one feature at a time.
- Never change API contracts without team approval.
- Test after every major merge.
- Never expose credentials.

## 10. Project-Specific Endpoints

To be finalized based on the assigned concept.
