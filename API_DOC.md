# Playwright API

REST API for controlling Playwright browser automation

Version: 1.0

## Authentication

API key authentication can be enabled by setting the `API_KEY` environment variable.
When enabled, all requests must include the `x-api-key` header with a valid API key.

- If `API_KEY` is not set: No authentication required
- If `API_KEY` is set but empty: Authentication required but no valid keys
- If `API_KEY` contains values: Authentication required with valid keys from the comma-separated list

## Endpoints

### Get all active browser sessions

`GET /sessions`

#### Parameters

| Name | Located in | Description | Required | Schema |
| ---- | ---------- | ----------- | -------- | ------ |
| x-api-key | header | API Key for authentication (required if API_KEY environment variable is set) | No | string |

#### Responses

| Code | Description |
| ---- | ----------- |
| 200 | List of all sessions |

### Create a new browser session

`POST /session/new`

#### Parameters

| Name | Located in | Description | Required | Schema |
| ---- | ---------- | ----------- | -------- | ------ |
| x-api-key | header | API Key for authentication (required if API_KEY environment variable is set) | No | string |

#### Request Body

```json
{
  "$ref": "#/components/schemas/CreateSessionDto"
}
```

#### Responses

| Code | Description |
| ---- | ----------- |
| 201 | Session created successfully |

### Create a new browser session with optional name

`GET /session/new`

#### Parameters

| Name | Located in | Description | Required | Schema |
| ---- | ---------- | ----------- | -------- | ------ |
| x-api-key | header | API Key for authentication (required if API_KEY environment variable is set) | No | string |
| name | query |  | Yes | string |

#### Responses

| Code | Description |
| ---- | ----------- |
| 201 | Session created successfully |

### Navigate to a URL in the specified session

`POST /session/{id}/goto`

#### Parameters

| Name | Located in | Description | Required | Schema |
| ---- | ---------- | ----------- | -------- | ------ |
| x-api-key | header | API Key for authentication (required if API_KEY environment variable is set) | No | string |
| id | path | Session ID | Yes | string |

#### Request Body

```json
{
  "$ref": "#/components/schemas/GotoUrlDto"
}
```

#### Responses

| Code | Description |
| ---- | ----------- |
| 200 | Navigation successful |

### Navigate to a URL in the specified session

`GET /session/{id}/goto`

#### Parameters

| Name | Located in | Description | Required | Schema |
| ---- | ---------- | ----------- | -------- | ------ |
| x-api-key | header | API Key for authentication (required if API_KEY environment variable is set) | No | string |
| id | path | Session ID | Yes | string |
| url | query |  | Yes | string |

#### Responses

| Code | Description |
| ---- | ----------- |
| 200 | Navigation successful |

### Take a screenshot of the current page

`GET /session/{id}/screenshot`

#### Parameters

| Name | Located in | Description | Required | Schema |
| ---- | ---------- | ----------- | -------- | ------ |
| x-api-key | header | API Key for authentication (required if API_KEY environment variable is set) | No | string |
| id | path | Session ID | Yes | string |

#### Responses

| Code | Description |
| ---- | ----------- |
| 200 | Screenshot taken successfully |

### Get the current page DOM

`GET /session/{id}/dom`

#### Parameters

| Name | Located in | Description | Required | Schema |
| ---- | ---------- | ----------- | -------- | ------ |
| x-api-key | header | API Key for authentication (required if API_KEY environment variable is set) | No | string |
| id | path | Session ID | Yes | string |

#### Responses

| Code | Description |
| ---- | ----------- |
| 200 | DOM content |

### Search for elements in the DOM

`POST /session/{id}/search`

#### Parameters

| Name | Located in | Description | Required | Schema |
| ---- | ---------- | ----------- | -------- | ------ |
| x-api-key | header | API Key for authentication (required if API_KEY environment variable is set) | No | string |
| id | path | Session ID | Yes | string |

#### Request Body

```json
{
  "$ref": "#/components/schemas/DOMSearchDto"
}
```

#### Responses

| Code | Description |
| ---- | ----------- |
| 200 | Search results |

### Type text into an element

`POST /session/{id}/type`

#### Parameters

| Name | Located in | Description | Required | Schema |
| ---- | ---------- | ----------- | -------- | ------ |
| x-api-key | header | API Key for authentication (required if API_KEY environment variable is set) | No | string |
| id | path | Session ID | Yes | string |

#### Request Body

```json
{
  "$ref": "#/components/schemas/TypeTextDto"
}
```

#### Responses

| Code | Description |
| ---- | ----------- |
| 200 | Text typed successfully |

### Click an element or coordinates on the page

`POST /session/{id}/click`

#### Parameters

| Name | Located in | Description | Required | Schema |
| ---- | ---------- | ----------- | -------- | ------ |
| x-api-key | header | API Key for authentication (required if API_KEY environment variable is set) | No | string |
| id | path | Session ID | Yes | string |

#### Request Body

```json
{
  "$ref": "#/components/schemas/ClickElementDto"
}
```

#### Responses

| Code | Description |
| ---- | ----------- |
| 200 | Click performed successfully |

### Keep a browser session alive

`POST /session/{id}/keepalive`

#### Parameters

| Name | Located in | Description | Required | Schema |
| ---- | ---------- | ----------- | -------- | ------ |
| x-api-key | header | API Key for authentication (required if API_KEY environment variable is set) | No | string |
| id | path | Session ID | Yes | string |

#### Responses

| Code | Description |
| ---- | ----------- |
| 200 | Session kept alive successfully |

### Close and remove a browser session

`DELETE /session/{id}`

#### Parameters

| Name | Located in | Description | Required | Schema |
| ---- | ---------- | ----------- | -------- | ------ |
| x-api-key | header | API Key for authentication (required if API_KEY environment variable is set) | No | string |
| id | path | Session ID | Yes | string |

#### Responses

| Code | Description |
| ---- | ----------- |
| 200 | Session closed successfully |


## Data Types

### SessionResponseDto

| Property | Type | Description | Required |
| -------- | ---- | ----------- | -------- |
| id | string | Unique identifier of the session | Yes |
| name | string | Name of the session | Yes |

### CreateSessionDto

| Property | Type | Description | Required |
| -------- | ---- | ----------- | -------- |
| name | string | Name of the browser session | Yes |

### GotoUrlDto

| Property | Type | Description | Required |
| -------- | ---- | ----------- | -------- |
| url | string | URL to navigate to | Yes |

### SuccessResponseDto

| Property | Type | Description | Required |
| -------- | ---- | ----------- | -------- |
| success | boolean | Whether the operation was successful | Yes |

### DOMSearchDto

| Property | Type | Description | Required |
| -------- | ---- | ----------- | -------- |
| method | enum: css, xpath, text, role, testid | Search method to use | Yes |
| selector | string | Selector string to search for | Yes |
| exact | boolean | Whether to perform exact text matching | No |
| timeout | number | Timeout in milliseconds | No |
| all | boolean | Whether to return all matches or just the first one | No |
| innerText | boolean | Whether to return innerText of matches | No |
| innerHTML | boolean | Whether to return innerHTML of matches | No |
| attributes | array | List of attributes to return for each match | No |

### TypeTextDto

| Property | Type | Description | Required |
| -------- | ---- | ----------- | -------- |
| selector | string | Selector to find the element | Yes |
| text | string | Text to type into the element | Yes |

### ClickElementDto

| Property | Type | Description | Required |
| -------- | ---- | ----------- | -------- |
| selector | string | Selector to find the element | No |
| x | number | X coordinate to click | No |
| y | number | Y coordinate to click | No |

